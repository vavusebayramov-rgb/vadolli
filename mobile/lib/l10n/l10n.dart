import 'strings.dart';

/// Çoxdillilik: az (mənbə), en, tr, ru. Açar Azərbaycan mətninin özüdür:
///   tr('Kəşf et')               → "Explore"
///   tr('{n} nəticə', {'n': 12}) → "12 results"
/// Lüğət: mobile/i18n/*.tsv + web/i18n/*.tsv → lib/l10n/strings.dart (tool/i18n_build.py).
/// Tərcümə yoxdursa Azərbaycan mətni göstərilir; test/i18n_test.dart çatışmayanları tapır.
const kLangs = <(String, String, String)>[
  ('az', 'Azərbaycanca', '🇦🇿'),
  ('en', 'English', '🇬🇧'),
  ('tr', 'Türkçe', '🇹🇷'),
  ('ru', 'Русский', '🇷🇺'),
];

String _lang = 'az';
String get currentLang => _lang;
set currentLang(String l) => _lang = kLangs.any((x) => x.$1 == l) ? l : 'az';

const _idx = {'en': 0, 'tr': 1, 'ru': 2};

String tr(String az, [Map<String, Object>? vars]) {
  var s = _lang == 'az' ? az : (kStrings[az]?[_idx[_lang]!] ?? az);
  vars?.forEach((k, v) => s = s.replaceAll('{$k}', '$v'));
  return s;
}

/// Kataloq adları: serverdən gələn i18n sahəsi ({en, tr, ru}); yoxdursa Azərbaycanca ad.
String loc(String az, Map<String, String>? i18n) => _lang == 'az' ? az : (i18n?[_lang] ?? az);
