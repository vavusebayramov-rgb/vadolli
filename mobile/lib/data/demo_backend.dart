import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

/// Demo rejimi: server olmadan, telefonun yaddaşında işləyən sadə API.
/// Backend-in davranışını təqlid edir (moderasiya, şikayət, müqayisə, axtarış).
/// Tətbiq bağlananda məlumat sıfırlanır. Build: --dart-define=DEMO=true
class DemoBackend {
  /// [catalogJson] — assets/istanbul_catalog.json (backend/src/catalog/istanbul.json ilə eyni fayl).
  DemoBackend(String catalogJson) : _catalog = jsonDecode(catalogJson) as Map<String, dynamic> {
    _seed();
  }

  final Map<String, dynamic> _catalog;
  final _offers = <Map<String, dynamic>>[];
  final _users = <String, Map<String, dynamic>>{}; // username → user
  final _tokens = <String, String>{}; // token → username
  final _reports = <Map<String, dynamic>>[];
  final _reviews = <Map<String, dynamic>>[];
  int _seq = 0;

  http.Client get client => MockClient(_handle);

  List<Map<String, dynamic>> get _cats => (_catalog['categories'] as List).cast<Map<String, dynamic>>();

  static const sampleNote =
      'Nümunə elan: real satıcı deyil. Qiymət İstanbul turist bölgələri üçün 2026-cı ilin təxmini aralığındadır.';

  void _seed() {
    final now = DateTime.now().toUtc();
    for (final (i, d) in (_catalog['samples'] as List).cast<Map<String, dynamic>>().indexed) {
      final t = now.subtract(Duration(minutes: i)).toIso8601String();
      _offers.add({
        'id': 'demo-$i', 'name': d['name'], 'category': d['category'], 'sub': d['sub'], 'service': d['service'],
        'price': d['price'], 'currency': 'TRY', 'unit': d['unit'], 'area': d['area'], 'city': 'İstanbul',
        'kind': d['kind'], 'hours': d['hours'], 'notes': sampleNote, 'lat': d['lat'], 'lon': d['lon'],
        'state': 'approved', 'isDemo': true, 'owner': null, 'photoUrl': null, 'createdAt': t, 'updatedAt': t,
      });
    }
  }

  String _groupName(String cat, String sub) {
    for (final c in _cats) {
      if (c['slug'] != cat) continue;
      for (final g in (c['groups'] as List).cast<Map<String, dynamic>>()) {
        if (g['slug'] == sub) return g['name'] as String;
      }
    }
    return '';
  }

  // ---------- köməkçilər ----------

  static List<String> words(String v) {
    const map = {'ə': 'e', 'ı': 'i', 'i̇': 'i', 'ş': 's', 'ç': 'c', 'ğ': 'g', 'ö': 'o', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u'};
    var s = v.replaceAll('İ', 'i').replaceAll('I', 'ı').toLowerCase();
    map.forEach((k, r) => s = s.replaceAll(k, r));
    return s
        .split(RegExp(r'[^a-z0-9]+'))
        .where((w) => w.isNotEmpty)
        .map((w) => w.replaceAllMapped(RegExp('sh|ch|kh|gh'), (m) => {'sh': 's', 'ch': 'c', 'kh': 'x', 'gh': 'g'}[m[0]]!))
        .toList();
  }

  String _catName(String slug) => _cats.firstWhere((c) => c['slug'] == slug, orElse: () => {'name': slug})['name'] as String;

  bool _matches(Map<String, dynamic> o, List<String> terms) {
    if (terms.isEmpty) return true;
    final ws = words('${o['name']} ${o['service']} ${_groupName(o['category'] as String, o['sub'] as String? ?? '')} '
        '${_catName(o['category'] as String)} ${o['area']} ${o['kind']}');
    return terms.every((t) => ws.any((w) => w.startsWith(t)));
  }

  bool _public(Map<String, dynamic> o) => o['state'] == 'approved';

  Map<String, dynamic> _view(Map<String, dynamic> o, String? me) =>
      {...o, 'mine': me != null && o['owner'] == me}..remove('owner');

  Map<String, dynamic> _user(String name) => {
        'id': 'u-$name', 'username': name, 'role': 'moderator', 'moderator': true,
      };

  http.Response _json(Object? body, [int status = 200]) => http.Response.bytes(
      utf8.encode(jsonEncode(body)), status, headers: {'content-type': 'application/json; charset=utf-8'});
  http.Response _err(int status, String msg) => _json({'statusCode': status, 'error': msg}, status);

  // ---------- marşrutlar ----------

  Future<http.Response> _handle(http.Request req) async {
    await Future<void>.delayed(const Duration(milliseconds: 150)); // şəbəkə hissi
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
        'categories': [for (final c in _cats) {'slug': c['slug'], 'name': c['name'], 'icon': c['icon']}],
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
        return _err(400, '3–24 simvolluq hesab adı və ən azı 12 simvolluq şifrə seç.');
      }
      if (path == '/auth/register') {
        if (_users.containsKey(name)) return _err(409, 'Bu hesab adı artıq istifadə olunur.');
        _users[name] = {'password': pass};
      } else if (_users[name]?['password'] != pass) {
        return _err(401, 'Hesab adı və ya şifrə yanlışdır.');
      }
      final token = 'demo-${++_seq}';
      _tokens[token] = name;
      return _json({'accessToken': token, 'expiresIn': 604800, 'user': _user(name)}, path.endsWith('register') ? 201 : 200);
    }
    if (m == 'GET' && path == '/auth/me') return me == null ? _err(401, 'Əvvəl hesabına daxil ol.') : _json(_user(me));

    if (seg.isNotEmpty && seg[0] == 'offers') {
      if (m == 'GET' && seg.length == 1) {
        final terms = words(q['q'] ?? '');
        final max = double.tryParse(q['maxPrice'] ?? '');
        final items = _offers.where((o) =>
            _public(o) &&
            (q['category'] == null || o['category'] == q['category']) &&
            (q['sub'] == null || o['sub'] == q['sub']) &&
            (q['kind'] == null || o['kind'] == q['kind']) &&
            (max == null || (o['price'] as num) <= max) &&
            _matches(o, terms)).toList();
        items.sort((a, b) => q['sort'] == 'price'
            ? (a['price'] as num).compareTo(b['price'] as num)
            : (b['createdAt'] as String).compareTo(a['createdAt'] as String));
        final limit = int.tryParse(q['limit'] ?? '') ?? 100;
        return _json({'items': items.take(limit).map((o) => _view(o, me)).toList(), 'total': items.length});
      }
      if (m == 'GET' && seg.length == 2 && seg[1] == 'mine') {
        if (me == null) return _err(401, 'Əvvəl hesabına daxil ol.');
        return _json(_offers.where((o) => o['owner'] == me).map((o) => _view(o, me)).toList());
      }
      if (m == 'POST' && seg.length == 1) {
        if (me == null) return _err(401, 'Elan əlavə etmək üçün hesabına daxil ol.');
        final now = DateTime.now().toUtc().toIso8601String();
        final o = {
          'id': 'o-${++_seq}', 'name': body['name'], 'category': body['category'], 'sub': body['sub'] ?? '', 'service': body['service'],
          'price': body['price'], 'currency': 'TRY', 'unit': body['unit'] ?? '', 'area': body['area'], 'city': 'İstanbul',
          'kind': body['kind'], 'hours': body['hours'] ?? '', 'notes': body['notes'] ?? '', 'lat': body['lat'], 'lon': body['lon'],
          'state': 'pending', 'isDemo': false, 'owner': me, 'photoUrl': body['photo'], 'createdAt': now, 'updatedAt': now,
        };
        _offers.insert(0, o);
        return _json(_view(o, me), 201);
      }
      final o = seg.length >= 2 ? _offers.where((x) => x['id'] == seg[1]).firstOrNull : null;
      final visible = o != null && (_public(o) || o['owner'] == me || me != null);
      if (!visible) return _err(404, 'Elan tapılmadı.');
      if (m == 'GET' && seg.length == 2) return _json(_view(o, me));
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
        final key = words(o['service'] as String).join(' ');
        final items = _offers.where((x) => _public(x) && x['category'] == o['category'] && x['unit'] == o['unit'] &&
            x['isDemo'] == o['isDemo'] && words(x['service'] as String).join(' ') == key).toList()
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
          'detail': body['detail'] ?? '', 'status': 'open', 'createdAt': DateTime.now().toUtc().toIso8601String(), 'resolvedAt': null});
        return _json({'status': 'open'}, 201);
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
        o['updatedAt'] = DateTime.now().toUtc().toIso8601String();
        _reviews.add({'id': '${++_seq}', 'offerId': o['id'], 'decision': decision, 'reason': reason,
          'reviewedAt': o['updatedAt'], 'reviewer': me, 'offerName': o['name']});
        return _json({'id': o['id'], 'state': decision});
      }
      if (m == 'POST' && seg.length == 4 && seg[1] == 'reports') {
        final r = _reports.where((x) => x['id'] == seg[2]).firstOrNull;
        if (r == null || r['status'] != 'open') return _err(409, 'Şikayət artıq açıq deyil.');
        final now = DateTime.now().toUtc().toIso8601String();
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
