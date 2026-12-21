import '../utils/search.dart';

/// backend/src/modules/assistant/parse.ts-in Dart versiyası — demo rejimində (serversiz) səsli axtarış üçün.
/// Qaydalar eynidir: qrup/kateqoriya adları 4 dildə, rayon, qiymət həddi, "ucuz", "yaxın", "indi açıq".
Set<String> _w(String s) => searchWords(s).toSet();
final _cheap = _w('ucuz ucuzu ən ucuz cheap cheapest budget inexpensive дешево дешевый дешёвый дешевле самый ekonomik uygun');
final _near = _w('yaxın yaxında yaxınlıqda yaxinliqda near nearby close closest around yakın yakında yakınımda civar рядом близко поблизости ближайший недалеко');
final _open = _w('açıq indi hazırda open now currently açık şimdi открыт открытый сейчас');
final _limit = _w('qədər qeder aşağı altı alti -dan under below less max maximum up to kadar altında az до дешевле меньше максимум не дороже');
final _currency = _w('lira lirə tl try ₺ лир лиры лира');
final _stop = _w('mən mənə men mene bir harada harda hara var tap göstər axtar istəyirəm lazımdır olan üçün və ilə da də ən '
    'i me my a an the find show search where is are for in at to of with want need please some any get '
    'ben bana bir nerede var bul göster istiyorum lazım için ve ile de da en '
    'я мне где есть найди найти покажи хочу нужно нужен в на для и с самый istanbul istanbulda стамбул стамбуле');

bool _isCurrency(String x) =>
    _currency.contains(x) || RegExp(r'^\d+(tl|try|lira)$').hasMatch(x) || ['lira', 'lire', 'лир'].any(x.startsWith);
bool _isLimit(String x) => _limit.contains(x) || _cheap.contains(x);

bool _matches(String word, String token) {
  if (word == token) return true;
  if (word.length >= 4 && token.startsWith(word)) return true;
  return token.length >= 4 && word.startsWith(token) && word.length - token.length <= 4;
}

Set<String> _tokens(Map<String, dynamic> x) {
  final i = (x['i18n'] as Map?) ?? const {};
  return searchWords('${x['name']} ${i['en'] ?? ''} ${i['tr'] ?? ''} ${i['ru'] ?? ''}').where((t) => t.length >= 3).toSet();
}

const _chipText = {
  'az': ['Ucuzdan bahaya', 'Yaxınlıqda', 'İndi açıq'],
  'en': ['Cheapest first', 'Nearby', 'Open now'],
  'tr': ['Ucuzdan pahalıya', 'Yakında', 'Şimdi açık'],
  'ru': ['Сначала дешёвые', 'Рядом', 'Открыто сейчас'],
};

/// [catalog] — istanbul_catalog.json. Nəticə backend-in /assistant/parse cavabı ilə eyni formadadır.
Map<String, dynamic> parseQuery(Map<String, dynamic> catalog, String text, String lang) {
  final words = searchWords(text.length > 300 ? text.substring(0, 300) : text).take(30).toList();
  final used = <int>{};
  final r = <String, dynamic>{
    'q': '', 'category': null, 'sub': null, 'maxPrice': null, 'sort': null, 'near': false, 'openNow': false, 'area': null,
  };

  for (var i = 0; i < words.length; i++) {
    if (!RegExp(r'^\d{1,6}$').hasMatch(words[i])) continue;
    final around = words.sublist(i - 3 < 0 ? 0 : i - 3, i + 4 > words.length ? words.length : i + 4);
    if (around.any((x) => _isLimit(x) || _isCurrency(x))) {
      r['maxPrice'] = int.parse(words[i]);
      used.add(i);
      for (var j = 0; j < words.length; j++) {
        if ((j - i).abs() <= 3 && (_isLimit(words[j]) || _isCurrency(words[j]))) used.add(j);
      }
    }
  }
  for (var i = 0; i < words.length; i++) {
    final w = words[i];
    if (_cheap.contains(w)) { r['sort'] = 'price'; used.add(i); }
    if (_near.contains(w)) { r['near'] = true; used.add(i); }
    if (_open.contains(w)) { r['openNow'] = true; used.add(i); }
    if (_stop.contains(w)) used.add(i);
  }

  for (final a in (catalog['areas'] as List).cast<Map<String, dynamic>>()) {
    final idx = searchWords(a['name'] as String)
        .map((t) => List.generate(words.length, (i) => i).firstWhere((i) => !used.contains(i) && _matches(words[i], t), orElse: () => -1))
        .toList();
    if (idx.every((i) => i >= 0)) {
      r['area'] = a;
      used.addAll(idx);
      break;
    }
  }

  final cats = (catalog['categories'] as List).cast<Map<String, dynamic>>();
  List<int> hits(Set<String> tokens) =>
      [for (var i = 0; i < words.length; i++) if (!used.contains(i) && tokens.any((t) => _matches(words[i], t))) i];
  (Map<String, dynamic>, Map<String, dynamic>, List<int>)? best;
  for (final c in cats) {
    for (final g in (c['groups'] as List).cast<Map<String, dynamic>>()) {
      final h = hits(_tokens(g));
      if (h.isNotEmpty && (best == null || h.length > best.$3.length)) best = (c, g, h);
    }
  }
  Map<String, dynamic>? cat, grp;
  if (best != null) {
    cat = best.$1; grp = best.$2;
    used.addAll(best.$3);
  } else {
    for (final c in cats) {
      final h = hits(_tokens(c));
      if (h.isNotEmpty) { cat = c; used.addAll(h); break; }
    }
  }
  r['category'] = cat?['slug'];
  r['sub'] = grp?['slug'];
  r['q'] = [for (var i = 0; i < words.length; i++) if (!used.contains(i) && !RegExp(r'^\d+$').hasMatch(words[i])) words[i]].join(' ');
  if (r['near'] == true && r['area'] == null) r['sort'] ??= 'distance';

  String label(Map<String, dynamic> x) => lang == 'az' ? x['name'] as String : ((x['i18n'] as Map?)?[lang] as String? ?? x['name'] as String);
  final t = _chipText[lang] ?? _chipText['az']!;
  r['chips'] = [
    if (grp != null) label(grp) else if (cat != null) label(cat),
    if ((r['q'] as String).isNotEmpty) '“${r['q']}”',
    if (r['area'] != null) '📍 ${(r['area'] as Map)['name']}',
    if (r['maxPrice'] != null) '≤ ${r['maxPrice']} ₺',
    if (r['sort'] == 'price') t[0],
    if (r['near'] == true) t[1],
    if (r['openNow'] == true) t[2],
  ];
  return r;
}
