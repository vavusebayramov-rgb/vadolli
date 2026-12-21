import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:vadolli/app.dart';
import 'package:vadolli/data/api.dart';
import 'package:vadolli/data/app_state.dart';

Map<String, Object?> offer(String id, String name, String service, num price, {String unit = 'porsiya'}) => {
      'id': id, 'name': name, 'category': 'yemek', 'service': service, 'price': price, 'currency': 'TRY',
      'unit': unit, 'area': 'Beşiktaş', 'city': 'İstanbul', 'kind': 'Sabit', 'hours': '11:00–22:00', 'notes': '',
      'lat': 41.04, 'lon': 29.0, 'state': 'approved', 'isDemo': true, 'mine': false, 'photoUrl': null,
      'createdAt': '2026-12-17T10:00:00.000Z', 'updatedAt': '2026-12-17T10:00:00.000Z',
    };

final meta = {
  'city': 'İstanbul', 'currency': 'TRY',
  'categories': [
    {'slug': 'yemek', 'name': 'Yemək', 'icon': 'restaurant'},
    {'slug': 'berber', 'name': 'Bərbər', 'icon': 'content_cut'},
  ],
  'kinds': ['Sabit', 'Səyyar', 'Fərdi', 'Evdən'],
  'units': ['porsiya', 'ədəd', 'kq', 'litr', 'xidmət'],
  'reportCategories': ['Yanlış məlumat', 'Qayda pozuntusu', 'Digər'],
  'limits': {'photoBytes': 1048576, 'passwordMin': 12},
};

void main() {
  late List<Uri> requests;

  MockClient fakeServer() => MockClient((req) async {
        requests.add(req.url);
        http.Response json(Object body, [int status = 200]) =>
            http.Response.bytes(utf8.encode(jsonEncode(body)), status, headers: {'content-type': 'application/json'});
        final p = req.url.path;
        if (p == '/api/meta') return json(meta);
        if (p == '/api/offers') {
          final q = req.url.queryParameters['q'] ?? '';
          final all = [offer('1', 'Beşiktaş dönərçisi', 'Toyuq dönər', 79), offer('2', 'Səyyar qutabçı', 'Qutab', 45, unit: 'ədəd')];
          final items = q.isEmpty ? all : all.where((o) => (o['service'] as String).toLowerCase().contains('qutab')).toList();
          return json({'items': items, 'total': items.length});
        }
        if (p == '/api/offers/1') return json(offer('1', 'Beşiktaş dönərçisi', 'Toyuq dönər', 79));
        if (p == '/api/offers/1/compare') {
          return json({'service': 'Toyuq dönər', 'unit': 'porsiya', 'currency': 'TRY', 'isDemo': true,
            'items': [offer('1', 'Beşiktaş dönərçisi', 'Toyuq dönər', 79), offer('3', 'Kadıköy dönərçisi', 'Toyuq dönər', 95)]});
        }
        return json({'error': 'Tapılmadı'}, 404);
      });

  Future<AppState> pumpApp(WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({'vadolli.lang': 'az'});
    requests = [];
    final state = AppState(VadolliApi(baseUrl: 'http://test', client: fakeServer()), await SharedPreferences.getInstance());
    await state.init();
    await tester.pumpWidget(VadolliApp(state: state));
    await tester.pumpAndSettle();
    return state;
  }

  testWidgets('kataloq yüklənir, axtarış serverə gedir', (tester) async {
    await pumpApp(tester);
    expect(find.text('Bu gün nəyə ehtiyacın var?'), findsOneWidget);
    expect(find.text('Beşiktaş dönərçisi'), findsOneWidget);
    expect(find.text('2 nəticə'), findsOneWidget);
    expect(find.text('Yemək'), findsWidgets);

    await tester.enterText(find.byType(TextField).first, 'qutab');
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();
    expect(requests.last.queryParameters['q'], 'qutab');
    expect(find.text('1 nəticə'), findsOneWidget);
    expect(find.text('Beşiktaş dönərçisi'), findsNothing);
  });

  testWidgets('seçilmişlərə əlavə və detal → qiymət müqayisəsi', (tester) async {
    final state = await pumpApp(tester);
    await tester.tap(find.byTooltip('Seçilmişlərə əlavə et').first);
    await tester.pumpAndSettle();
    expect(state.favorites, ['1']);

    await tester.tap(find.text('Beşiktaş dönərçisi'));
    await tester.pumpAndSettle();
    expect(find.text('Qiymətləri müqayisə et'), findsOneWidget);
    await tester.tap(find.text('Qiymətləri müqayisə et'));
    await tester.pumpAndSettle();
    expect(find.text('Qiymət müqayisəsi'), findsOneWidget);
    expect(find.text('Ən ucuz'), findsOneWidget);
    expect(find.text('Kadıköy dönərçisi'), findsOneWidget);
  });

  testWidgets('dil dəyişir: ingiliscə və rusca', (tester) async {
    final state = await pumpApp(tester);
    expect(find.text('Kəşf et'), findsOneWidget);
    expect(find.text('TEST'), findsWidgets); // nümunə obyekt nişanı
    await tester.tap(find.byTooltip('Dil: AZ'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('English'));
    await tester.pumpAndSettle();
    expect(state.lang, 'en');
    expect(find.text('Explore'), findsOneWidget);
    expect(find.text('2 results'), findsOneWidget);
    expect(requests.last.queryParameters.containsKey('q'), isFalse);
    await state.setLang('ru');
    await tester.pumpAndSettle();
    expect(find.text('Kəşf et'), findsNothing);
    await state.setLang('az');
    await tester.pumpAndSettle();
  });

  testWidgets('elan əlavə etmək girişi tələb edir', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('Əlavə et'));
    await tester.pumpAndSettle();
    expect(find.text('Elan əlavə etmək üçün daxil ol və ya hesab yarat.'), findsOneWidget);
    expect(find.text('Hesab adı'), findsOneWidget);
  });
}

