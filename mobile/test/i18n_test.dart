import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:vadolli/l10n/l10n.dart';
import 'package:vadolli/l10n/strings.dart';

/// Hər tr('…') açarının en/tr/ru tərcüməsi olmalıdır (lüğət: web/i18n + mobile/i18n → tool/i18n_build.py).
void main() {
  test('bütün tr() açarlarının tərcüməsi var', () {
    final keys = <String>{};
    final re = RegExp(r"\btr\(\s*'((?:[^'\\]|\\.)*)'");
    for (final f in Directory('lib').listSync(recursive: true).whereType<File>()) {
      if (!f.path.endsWith('.dart') || f.path.endsWith('strings.dart')) continue;
      for (final m in re.allMatches(f.readAsStringSync())) {
        keys.add(m[1]!.replaceAll(r"\'", "'"));
      }
    }
    expect(keys.length, greaterThan(150));
    final missing = keys.where((k) => !kStrings.containsKey(k)).toList()..sort();
    expect(missing, isEmpty, reason: 'mobile/i18n/mobile.tsv-ə əlavə et, sonra: python3 tool/i18n_build.py');
    for (final e in kStrings.entries) {
      final vars = RegExp(r'\{(\w+)\}').allMatches(e.key).map((m) => m[1]).toSet();
      for (final t in e.value) {
        expect(t.trim(), isNotEmpty, reason: e.key);
        expect(RegExp(r'\{(\w+)\}').allMatches(t).map((m) => m[1]).toSet(), vars, reason: '${e.key} → $t');
      }
    }
  });

  test('tr: dil seçimi, dəyişənlər, naməlum dil', () {
    currentLang = 'en';
    expect(tr('Kəşf et'), 'Explore');
    expect(tr('{n} nəticə', {'n': 3}), contains('3'));
    currentLang = 'ru';
    expect(tr('Kəşf et'), isNot('Kəşf et'));
    currentLang = 'xx';
    expect(currentLang, 'az');
    expect(tr('Kəşf et'), 'Kəşf et');
    expect(loc('Dönər', {'en': 'Doner'}), 'Dönər');
    currentLang = 'en';
    expect(loc('Dönər', {'en': 'Doner'}), 'Doner');
    currentLang = 'az';
  });
}
