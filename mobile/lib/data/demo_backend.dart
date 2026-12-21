import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import '../utils/hours.dart';
import '../utils/search.dart';
import 'assistant_parser.dart';

/// Demo rejimi: server olmadan, telefonun yaddaşında işləyən API (--dart-define=DEMO=true).
/// Backend-in davranışını təqlid edir: moderasiya, şikayət, müqayisə, axtarış (4 dil), reytinq,
/// rezervasiya sorğuları, bildirişlər, admin paneli və səsli axtarışın təhlili.
/// Fərqlər (yalnız demoda): yeni hesab admin olur; TEST obyektinə göndərilən sorğu bir neçə saniyəyə
/// avtomatik qəbul edilir ki, bütün axını bir telefonda sınamaq mümkün olsun. Tətbiq bağlananda məlumat sıfırlanır.
class DemoBackend {
  /// [catalogJson] — assets/istanbul_catalog.json (backend/src/catalog/istanbul.json ilə eyni fayl).
  DemoBackend(String catalogJson, {this.autoReplyDelay = const Duration(seconds: 4)})
      : _catalog = jsonDecode(catalogJson) as Map<String, dynamic> {
    _seed();
  }

  final Duration autoReplyDelay;
  final Map<String, dynamic> _catalog;
  final _offers = <Map<String, dynamic>>[];
  final _users = <String, Map<String, dynamic>>{}; // username → user
  final _tokens = <String, String>{}; // token → username
  final _reports = <Map<String, dynamic>>[];
  final _reviews = <Map<String, dynamic>>[];
  final _ratings = <Map<String, dynamic>>[];
  final _requests = <Map<String, dynamic>>[];
  final _notifications = <Map<String, dynamic>>[];
  int _seq = 0;

  http.Client get client => MockClient(_handle);

  List<Map<String, dynamic>> get _cats => (_catalog['categories'] as List).cast<Map<String, dynamic>>();

  static const sampleNote = 'TEST obyekti: real satıcı deyil. Qiymət İstanbul turist bölgələri üçün 2026-cı ilin təxmini aralığındadır.';

  String _now() => DateTime.now().toUtc().toIso8601String();

  void _seed() {
    final now = DateTime.now().toUtc();
    for (final (i, d) in (_catalog['samples'] as List).cast<Map<String, dynamic>>().indexed) {
      final t = now.subtract(Duration(minutes: i)).toIso8601String();
      _offers.add({
        'id': 'demo-$i', 'name': d['name'], 'category': d['category'], 'sub': d['sub'], 'service': d['service'],
        'price': d['price'], 'currency': 'TRY', 'unit': d['unit'], 'area': d['area'], 'city': 'İstanbul',
        'kind': d['kind'], 'hours': d['hours'], 'notes': sampleNote, 'lat': d['lat'], 'lon': d['lon'],
        'phone': '', 'whatsapp': '', 'website': '',
        'state': 'approved', 'isDemo': true, 'owner': null, 'photoUrl': null, 'createdAt': t, 'updatedAt': t,
      });
    }
  }

  Map<String, dynamic>? _cat(String slug) => _cats.where((c) => c['slug'] == slug).firstOrNull;
  Map<String, dynamic>? _group(String cat, String sub) =>
      (_cat(cat)?['groups'] as List?)?.cast<Map<String, dynamic>>().where((g) => g['slug'] == sub).firstOrNull;

  List<String> _names(Map<String, dynamic>? x) {
    if (x == null) return const [];
    final i = (x['i18n'] as Map?) ?? const {};
    return [x['name'] as String, for (final l in ['en', 'tr', 'ru']) if (i[l] != null) i[l] as String];
  }

  /// Axtarış mətni: ad, xidmət, qrup, kateqoriya, ərazi, növ + kataloq tərcümələri (backend searchExtras kimi).
  String _searchText(Map<String, dynamic> o) {
    final cat = _cat(o['category'] as String);
    final sub = o['sub'] as String? ?? '';
    final groups = sub.isNotEmpty ? [?_group(o['category'] as String, sub)] : (cat?['groups'] as List? ?? const []).cast<Map<String, dynamic>>();
    final key = searchWords(o['service'] as String).join(' ');
    final item = groups.expand((g) => (g['items'] as List).cast<Map<String, dynamic>>())
        .where((i) => searchWords(i['name'] as String).join(' ') == key).firstOrNull;
    return [o['name'], o['service'], o['area'], o['kind'], ..._names(cat), if (sub.isNotEmpty) ..._names(_group(o['category'] as String, sub)), ..._names(item)]
        .join(' ');
  }

  final _searchCache = <String, List<String>>{};
  bool _matches(Map<String, dynamic> o, List<String> terms) {
    if (terms.isEmpty) return true;
    final ws = _searchCache['${o['id']}:${o['updatedAt']}'] ??= searchWords(_searchText(o));
    return terms.every((t) => ws.any((w) => w.startsWith(t)));
  }

  bool _public(Map<String, dynamic> o) => o['state'] == 'approved';

  Map<String, dynamic> _view(Map<String, dynamic> o, String? me) {
    final rs = _ratings.where((r) => r['offerId'] == o['id']).toList();
    final sum = rs.fold<int>(0, (a, r) => a + (r['stars'] as int));
    return {
      ...o,
      'mine': me != null && o['owner'] == me,
      'rating': {'avg': rs.isEmpty ? null : (sum / rs.length * 10).round() / 10, 'count': rs.length},
      'seller': o['owner'] == null ? null : {'username': o['owner']},
      'openNow': isOpenAt(o['hours'] as String? ?? '', istanbulMinute()),
    }..remove('owner');
  }

  Map<String, dynamic> _user(String name) => {'id': 'u-$name', 'username': name, 'role': _users[name]?['role'] ?? 'admin', 'moderator': true};

  void _notify(String? user, String type, Map<String, dynamic> data) {
    if (user == null) return;
    _notifications.add({'id': '${++_seq}', 'user': user, 'type': type, 'data': data, 'createdAt': _now(), 'readAt': null});
  }

  http.Response _json(Object? body, [int status = 200]) => http.Response.bytes(
      utf8.encode(jsonEncode(body)), status, headers: {'content-type': 'application/json; charset=utf-8'});
  http.Response _err(int status, String msg) => _json({'statusCode': status, 'error': msg}, status);

  List<Map<String, dynamic>> _list(Map<String, String> q, String? me) {
    final terms = searchWords(q['q'] ?? '');
    final max = double.tryParse(q['maxPrice'] ?? '');
    final box = q['bbox']?.split(',').map(double.tryParse).toList();
    final minute = istanbulMinute();
    final items = _offers.where((o) =>
        _public(o) &&
        (q['category'] == null || o['category'] == q['category']) &&
        (q['sub'] == null || o['sub'] == q['sub']) &&
        (q['kind'] == null || o['kind'] == q['kind']) &&
        (q['seller'] == null || o['owner'] == q['seller']) &&
        (max == null || (o['price'] as num) <= max) &&
        (q['openNow'] != 'true' || isOpenAt(o['hours'] as String? ?? '', minute) == true) &&
        (box == null || box.length != 4 || box.contains(null) || (o['lat'] != null &&
            (o['lat'] as num) >= box[0]! && (o['lat'] as num) <= box[2]! && (o['lon'] as num) >= box[1]! && (o['lon'] as num) <= box[3]!)) &&
        _matches(o, terms)).toList();
    items.sort((a, b) => q['sort'] == 'price'
        ? (a['price'] as num).compareTo(b['price'] as num)
        : (b['createdAt'] as String).compareTo(a['createdAt'] as String));
    return items;
  }

  Map<String, dynamic> _requestView(Map<String, dynamic> r) {
    final o = _offers.where((x) => x['id'] == r['offerId']).firstOrNull;
    return {...r, 'offerName': o?['name'] ?? '', 'offerService': o?['service'] ?? '', 'price': o?['price'] ?? 0, 'unit': o?['unit'] ?? ''};
  }

  // ---------- marşrutlar ----------

  Future<http.Response> _handle(http.Request req) async {
    await Future<void>.delayed(const Duration(milliseconds: 120)); // şəbəkə hissi
    final path = req.url.path.replaceFirst('/api', '');
    final q = req.url.queryParameters;
    final auth = req.headers['Authorization'] ?? req.headers['authorization'] ?? '';
    final me = auth.startsWith('Bearer ') ? _tokens[auth.substring(7)] : null;
    final body = req.body.isEmpty ? <String, dynamic>{} : jsonDecode(req.body) as Map<String, dynamic>;
    final m = req.method;
    final seg = path.split('/').where((s) => s.isNotEmpty).toList();

    if (m == 'GET' && path == '/meta') {
      return _json({
        'city': 'İstanbul', 'currency': 'TRY',
        'categories': [for (final c in _cats) {'slug': c['slug'], 'name': c['name'], 'icon': c['icon'], 'i18n': c['i18n']}],
        'languages': _catalog['languages'],
        'kinds': ['Sabit', 'Səyyar', 'Fərdi', 'Evdən'], 'units': _catalog['units'],
        'reportCategories': ['Yanlış məlumat', 'Qayda pozuntusu', 'Digər'],
        'limits': {'photoBytes': 1048576, 'passwordMin': 12},
        'catalog': [for (final c in _cats) {'slug': c['slug'], 'groups': c['groups']}],
        'catalogNote': _catalog['note'], 'areas': _catalog['areas'],
        'auth': {'googleClientId': null, 'apple': false},
      });
    }
    if (m == 'POST' && (path == '/auth/google' || path == '/auth/apple')) {
      return _err(503, 'Demo rejimində Google/Apple girişi işləmir: real server və Google Cloud açarları lazımdır.');
    }
    if (m == 'POST' && (path == '/auth/login' || path == '/auth/register')) {
      final name = (body['username'] as String? ?? '').toLowerCase();
      final pass = body['password'] as String? ?? '';
      if (!RegExp(r'^[a-z0-9_]{3,24}$').hasMatch(name) || pass.length < 12) {
        return _err(400, '3–24 simvolluq hesab adı və ən azı 12 simvolluq şifrə yaz.');
      }
      if (path == '/auth/register') {
        if (_users.containsKey(name)) return _err(409, 'Bu hesab adı artıq istifadə olunur.');
        _users[name] = {'password': pass, 'role': 'admin', 'createdAt': _now()};
      } else if (_users[name]?['password'] != pass) {
        return _err(401, 'Hesab adı və ya şifrə yanlışdır.');
      }
      final token = 'demo-${++_seq}';
      _tokens[token] = name;
      return _json({'accessToken': token, 'expiresIn': 604800, 'user': _user(name)}, path.endsWith('register') ? 201 : 200);
    }
    if (m == 'GET' && path == '/auth/me') return me == null ? _err(401, 'Əvvəl hesabına daxil ol.') : _json(_user(me));

    if (m == 'POST' && path == '/assistant/parse') {
      final text = (body['text'] as String? ?? '').trim();
      if (text.isEmpty) return _err(400, 'Sorğunu yaz və ya de.');
      final p = parseQuery(_catalog, text, body['lang'] as String? ?? 'az');
      Map<String, String> query(Map<String, dynamic> p) => {
            if ((p['q'] as String).isNotEmpty) 'q': p['q'] as String,
            if (p['category'] != null) 'category': p['category'] as String,
            if (p['sub'] != null) 'sub': p['sub'] as String,
            if (p['maxPrice'] != null) 'maxPrice': '${p['maxPrice']}',
            if (p['openNow'] == true) 'openNow': 'true',
          };
      var total = _list(query(p), me).length;
      var relaxed = false;
      if (total == 0 && (p['q'] as String).isNotEmpty && (p['category'] != null || p['area'] != null)) {
        final dropped = p['q'];
        p['q'] = '';
        p['chips'] = (p['chips'] as List).where((c) => c != '“$dropped”').toList();
        total = _list(query(p), me).length;
        relaxed = true;
      }
      return _json({...p, 'total': total, 'relaxed': relaxed});
    }

    if (seg.isNotEmpty && seg[0] == 'offers') {
      if (m == 'GET' && seg.length == 1) {
        final items = _list(q, me);
        final limit = int.tryParse(q['limit'] ?? '') ?? 100;
        return _json({'items': items.take(limit).map((o) => _view(o, me)).toList(), 'total': items.length});
      }
      if (m == 'GET' && seg.length == 2 && seg[1] == 'mine') {
        if (me == null) return _err(401, 'Əvvəl hesabına daxil ol.');
        return _json(_offers.where((o) => o['owner'] == me).map((o) => _view(o, me)).toList());
      }
      if (m == 'POST' && seg.length == 1) {
        if (me == null) return _err(401, 'Elan əlavə etmək üçün hesabına daxil ol.');
        final now = _now();
        final o = {
          'id': 'o-${++_seq}', 'name': body['name'], 'category': body['category'], 'sub': body['sub'] ?? '', 'service': body['service'],
          'price': body['price'], 'currency': 'TRY', 'unit': body['unit'] ?? '', 'area': body['area'], 'city': 'İstanbul',
          'kind': body['kind'], 'hours': body['hours'] ?? '', 'notes': body['notes'] ?? '', 'lat': body['lat'], 'lon': body['lon'],
          'phone': body['phone'] ?? '', 'whatsapp': body['whatsapp'] ?? '', 'website': body['website'] ?? '',
          'state': 'pending', 'isDemo': false, 'owner': me, 'photoUrl': body['photo'], 'createdAt': now, 'updatedAt': now,
        };
        _offers.insert(0, o);
        return _json(_view(o, me), 201);
      }
      final o = seg.length >= 2 ? _offers.where((x) => x['id'] == seg[1]).firstOrNull : null;
      final visible = o != null && (_public(o) || o['owner'] == me || me != null);
      if (!visible) return _err(404, 'Elan tapılmadı.');
      if (m == 'GET' && seg.length == 2) return _json(_view(o, me));
      if (m == 'PATCH' && seg.length == 2) {
        if (o['owner'] != me) return _err(404, 'Redaktə edə biləcəyin belə bir elan tapılmadı.');
        for (final k in ['name', 'category', 'sub', 'service', 'price', 'unit', 'area', 'kind', 'hours', 'notes', 'lat', 'lon', 'phone', 'whatsapp', 'website']) {
          if (body.containsKey(k)) o[k] = body[k];
        }
        if (body['photo'] != null) o['photoUrl'] = body['photo'];
        o['state'] = 'pending';
        o['updatedAt'] = _now();
        return _json(_view(o, me));
      }
      if (m == 'DELETE' && seg.length == 2) {
        if (o['owner'] != me) return _err(404, 'Silə biləcəyin belə bir elan tapılmadı.');
        _offers.remove(o);
        for (final r in _reports.where((r) => r['offerId'] == o['id'] && r['status'] == 'open')) {
          r['status'] = 'withdrawn';
        }
        return http.Response('', 204);
      }
      if (m == 'GET' && seg.length == 3 && seg[2] == 'compare') {
        if ((o['unit'] as String).isEmpty) return _err(400, 'Qiymət vahidi göstərilməyən elan müqayisə edilmir.');
        final key = searchWords(o['service'] as String).join(' ');
        final items = _offers.where((x) => _public(x) && x['category'] == o['category'] && x['unit'] == o['unit'] &&
            x['isDemo'] == o['isDemo'] && searchWords(x['service'] as String).join(' ') == key).toList()
          ..sort((a, b) => (a['price'] as num).compareTo(b['price'] as num));
        return _json({'service': o['service'], 'unit': o['unit'], 'currency': 'TRY', 'isDemo': o['isDemo'],
          'items': items.map((x) => _view(x, me)).toList()});
      }
      if (m == 'POST' && seg.length == 3 && seg[2] == 'reports') {
        if (me == null) return _err(401, 'Şikayət üçün hesabına daxil ol.');
        if (!_public(o) || o['owner'] == me) return _err(404, 'Şikayət edilə bilən belə bir elan yoxdur.');
        if (_reports.any((r) => r['offerId'] == o['id'] && r['reporter'] == me && r['status'] == 'open')) {
          return _err(409, 'Bu elanla bağlı açıq şikayətin artıq var.');
        }
        _reports.add({'id': '${++_seq}', 'offerId': o['id'], 'reporter': me, 'category': body['category'],
          'detail': body['detail'] ?? '', 'status': 'open', 'createdAt': _now(), 'resolvedAt': null});
        return _json({'status': 'open'}, 201);
      }
      if (seg.length >= 3 && seg[2] == 'ratings') {
        Map<String, dynamic> ratings() {
          final rs = _ratings.where((r) => r['offerId'] == o['id']).toList()..sort((a, b) => (b['updatedAt'] as String).compareTo(a['updatedAt'] as String));
          final v = _view(o, me)['rating'] as Map<String, dynamic>;
          return {...v, 'items': [for (final r in rs) {...r, 'mine': r['author'] == me}]};
        }
        if (m == 'GET' && seg.length == 3) return _json(ratings());
        if (me == null) return _err(401, 'Qiymətləndirmək üçün hesabına daxil ol.');
        if (m == 'POST' && seg.length == 3) {
          if (o['owner'] == me) return _err(403, 'Öz elanını qiymətləndirə bilməzsən.');
          final stars = body['stars'];
          if (stars is! int || stars < 1 || stars > 5) return _err(400, 'Ulduz sayını seç (1–5).');
          final old = _ratings.where((r) => r['offerId'] == o['id'] && r['author'] == me).firstOrNull;
          if (old != null) {
            old..['stars'] = stars..['text'] = body['text'] ?? ''..['updatedAt'] = _now();
          } else {
            _ratings.add({'id': '${++_seq}', 'offerId': o['id'], 'author': me, 'stars': stars, 'text': body['text'] ?? '', 'updatedAt': _now()});
          }
          _notify(o['owner'] as String?, 'rating_new', {'offerId': o['id'], 'offerName': o['name'], 'stars': stars, 'author': me});
          return _json(ratings());
        }
        if (m == 'DELETE' && seg.length == 4) {
          final r = _ratings.where((r) => r['id'] == seg[3] && r['offerId'] == o['id']).firstOrNull;
          if (r == null) return _err(404, 'Rəy tapılmadı.');
          _ratings.remove(r);
          return http.Response('', 204);
        }
      }
      if (m == 'POST' && seg.length == 3 && seg[2] == 'requests') {
        if (me == null) return _err(401, 'Sorğu göndərmək üçün hesabına daxil ol.');
        if (o['owner'] == me) return _err(403, 'Öz elanına sorğu göndərə bilməzsən.');
        final qty = body['quantity'] ?? 1;
        if (qty is! int || qty < 1 || qty > 100) return _err(400, 'Sayı yoxla (1–100).');
        final r = {
          'id': 'r-${++_seq}', 'offerId': o['id'], 'date': body['date'], 'time': body['time'] ?? '', 'quantity': qty,
          'note': body['note'] ?? '', 'contact': body['contact'] ?? '', 'status': 'new', 'sellerNote': '',
          'customer': me, 'seller': o['owner'] ?? 'test_satici', 'createdAt': _now(), 'updatedAt': _now(),
        };
        _requests.insert(0, r);
        _notify(o['owner'] as String?, 'request_new', {'requestId': r['id'], 'offerId': o['id'], 'offerName': o['name'], 'customer': me});
        if (o['owner'] == null) {
          // Yalnız demo: TEST obyekti adından avtomatik cavab — axını bir telefonda sınamaq üçün.
          Timer(autoReplyDelay, () {
            if (r['status'] != 'new') return;
            r..['status'] = 'accepted'..['sellerNote'] = 'TEST: avtomatik cavab (demo)'..['updatedAt'] = _now();
            _notify(me, 'request_status', {'requestId': r['id'], 'offerId': o['id'], 'offerName': o['name'], 'status': 'accepted', 'by': 'test_satici'});
          });
        }
        return _json(_requestView(r), 201);
      }
    }

    if (seg.isNotEmpty && seg[0] == 'requests') {
      if (me == null) return _err(401, 'Əvvəl hesabına daxil ol.');
      if (m == 'GET' && path == '/requests/mine') return _json(_requests.where((r) => r['customer'] == me).map(_requestView).toList());
      if (m == 'GET' && path == '/requests/incoming') return _json(_requests.where((r) => r['seller'] == me).map(_requestView).toList());
      if (m == 'POST' && seg.length == 3 && seg[2] == 'status') {
        final r = _requests.where((x) => x['id'] == seg[1]).firstOrNull;
        if (r == null || (r['seller'] != me && r['customer'] != me)) return _err(404, 'Sorğu tapılmadı.');
        final status = body['status'] as String?;
        final bySeller = status != 'cancelled';
        if (bySeller ? r['seller'] != me : r['customer'] != me) return _err(403, 'Bu əməliyyatı yalnız qarşı tərəf edə bilər.');
        final ok = bySeller ? r['status'] == 'new' : (r['status'] == 'new' || r['status'] == 'accepted');
        if (!ok) return _err(409, 'Sorğunun statusu artıq dəyişib.');
        r['status'] = status;
        if (bySeller) r['sellerNote'] = body['note'] ?? '';
        r['updatedAt'] = _now();
        final o = _offers.where((x) => x['id'] == r['offerId']).firstOrNull;
        _notify(bySeller ? r['customer'] as String : r['seller'] as String, 'request_status',
            {'requestId': r['id'], 'offerId': r['offerId'], 'offerName': o?['name'] ?? '', 'status': status, 'by': me});
        return _json(_requestView(r));
      }
    }

    if (seg.isNotEmpty && seg[0] == 'notifications') {
      if (me == null) return _err(401, 'Əvvəl hesabına daxil ol.');
      final mine = _notifications.where((n) => n['user'] == me).toList().reversed.toList();
      if (m == 'GET' && seg.length == 1) {
        return _json({'items': [for (final n in mine) {...n}..remove('user')], 'unread': mine.where((n) => n['readAt'] == null).length});
      }
      if (m == 'GET' && path == '/notifications/unread') return _json({'unread': mine.where((n) => n['readAt'] == null).length});
      if (m == 'POST' && path == '/notifications/read-all') {
        for (final n in mine) {
          n['readAt'] ??= _now();
        }
        return _json({'unread': 0});
      }
    }

    if (seg.isNotEmpty && seg[0] == 'admin') {
      if (me == null) return _err(401, 'Əvvəl hesabına daxil ol.');
      if (m == 'GET' && path == '/admin/stats') {
        return _json({
          'users': _users.length, 'usersWeek': _users.length,
          'offers': _offers.where((o) => o['owner'] != null).length, 'testOffers': _offers.where((o) => o['owner'] == null).length,
          'pending': _offers.where((o) => o['state'] == 'pending').length,
          'openReports': _reports.where((r) => r['status'] == 'open').length,
          'requests': _requests.length, 'acceptedRequests': _requests.where((r) => r['status'] == 'accepted').length,
          'ratings': _ratings.length,
          'byCategory': [
            for (final c in _cats)
              {'slug': c['slug'], 'name': c['name'], 'n': _offers.where((o) => _public(o) && o['category'] == c['slug']).length},
          ],
        });
      }
      if (m == 'GET' && path == '/admin/users') {
        final term = (q['q'] ?? '').toLowerCase();
        return _json([
          for (final e in _users.entries)
            if (term.isEmpty || e.key.contains(term))
              {'id': 'u-${e.key}', 'username': e.key, 'role': e.value['role'], 'createdAt': e.value['createdAt'],
                'offers': _offers.where((o) => o['owner'] == e.key).length},
        ]);
      }
      if (m == 'POST' && seg.length == 4 && seg[3] == 'role') {
        final name = seg[2].replaceFirst('u-', '');
        if (name == me) return _err(400, 'Öz rolunu dəyişə bilməzsən.');
        if (!_users.containsKey(name)) return _err(404, 'İstifadəçi tapılmadı.');
        _users[name]!['role'] = body['role'];
        return _json({'id': seg[2], 'role': body['role']});
      }
    }

    if (seg.isNotEmpty && seg[0] == 'moderation') {
      if (me == null) return _err(401, 'Əvvəl hesabına daxil ol.');
      if (m == 'GET' && path == '/moderation/queue') {
        return _json(_offers.where((o) => o['state'] == 'pending' && o['owner'] != me).map((o) => _view(o, me)).toList());
      }
      if (m == 'GET' && path == '/moderation/history') return _json(_reviews.reversed.toList());
      if (m == 'GET' && path == '/moderation/reports') {
        return _json(_reports.reversed.map((r) {
          final o = _offers.where((x) => x['id'] == r['offerId']).firstOrNull;
          return {...r, 'offerName': o?['name'] ?? 'Silinmiş elan', 'offerService': o?['service'] ?? ''}..remove('reporter');
        }).toList());
      }
      if (m == 'POST' && seg.length == 4 && seg[1] == 'offers') {
        final o = _offers.where((x) => x['id'] == seg[2]).firstOrNull;
        final decision = body['decision'] as String?;
        final reason = (body['reason'] as String? ?? '').trim();
        if (decision == 'rejected' && reason.isEmpty) return _err(400, 'İmtina səbəbi məcburidir.');
        if (o == null || o['state'] != 'pending' || o['owner'] == me) {
          return _err(409, 'Elan gözləmədə deyil və ya bu elana qərar verə bilməzsən.');
        }
        o['state'] = decision;
        o['updatedAt'] = _now();
        _reviews.add({'id': '${++_seq}', 'offerId': o['id'], 'decision': decision, 'reason': reason,
          'reviewedAt': o['updatedAt'], 'reviewer': me, 'offerName': o['name']});
        _notify(o['owner'] as String?, decision == 'approved' ? 'offer_approved' : 'offer_rejected',
            {'offerId': o['id'], 'offerName': o['name'], 'reason': reason});
        return _json({'id': o['id'], 'state': decision});
      }
      if (m == 'POST' && seg.length == 4 && seg[1] == 'reports') {
        final r = _reports.where((x) => x['id'] == seg[2]).firstOrNull;
        if (r == null || r['status'] != 'open') return _err(409, 'Şikayət artıq açıq deyil.');
        final now = _now();
        if (body['decision'] == 'hide') {
          final o = _offers.firstWhere((x) => x['id'] == r['offerId']);
          o['state'] = 'hidden';
          for (final x in _reports.where((x) => x['offerId'] == o['id'] && x['status'] == 'open')) {
            x['status'] = 'hidden';
            x['resolvedAt'] = now;
          }
          return _json({'status': 'hidden'});
        }
        r['status'] = 'dismissed';
        r['resolvedAt'] = now;
        return _json({'status': 'dismissed'});
      }
    }
    return _err(404, 'Səhifə tapılmadı.');
  }
}
