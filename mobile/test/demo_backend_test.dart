import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:vadolli/data/api.dart';
import 'package:vadolli/data/demo_backend.dart';
import 'package:vadolli/l10n/l10n.dart';

VadolliApi demoApi() => VadolliApi(
    baseUrl: 'http://demo',
    client: DemoBackend(File('assets/istanbul_catalog.json').readAsStringSync(), autoReplyDelay: const Duration(milliseconds: 10)).client);

void main() {
  tearDown(() => currentLang = 'az');

  test('demo: kataloq, axtarış, qeydiyyat, elan → moderasiya → yayım, müqayisə', () async {
    final api = demoApi();
    final meta = await api.meta();
    expect(meta.categories.length, greaterThan(15));
    expect(meta.areas, isNotEmpty);
    expect(meta.groups('yemek').map((g) => g.name), contains('Dönər'));
    expect(meta.group('yemek', 'doner')!.items.map((i) => i.name), contains('İskender kabab (ət dönərdən)'));
    final all = await api.offers();
    expect(all.length, greaterThan(300));
    expect(all.every((o) => o.hasLocation && o.isDemo && o.seller == null), isTrue);
    expect((await api.offers(q: 'shalvar qisaltma')).first.service, 'Şalvar qısaltma');
    expect(await api.offers(q: 'iskender'), isNotEmpty);
    final doner = await api.offers(category: 'yemek', sub: 'doner');
    expect(doner.length, greaterThan(20));
    expect(doner.every((o) => o.sub == 'doner'), isTrue);

    final it = meta.itemFor('yemek', 'doner', doner.first.service, doner.first.unit);
    expect(it, isNotNull);
    expect(it!.verdict(doner.first.price), 0);

    final (t1, u1) = await api.authenticate(register: true, username: 'satici', password: 'uzun-sinaq-sifresi');
    expect(u1.admin, isTrue); // demoda yeni hesab admin
    api.token = t1;
    final created = await api.createOffer({'name': 'Test', 'category': 'yemek', 'sub': 'doner', 'service': 'Toyuq dönər', 'price': 70,
      'unit': 'porsiya', 'area': 'Fatih', 'kind': 'Sabit', 'phone': '+90 532 000 00 00', 'photo': null});
    expect(created.sub, 'doner');
    expect(created.phone, '+90 532 000 00 00');
    expect((await api.queue()).where((o) => o.id == created.id), isEmpty); // öz elanı növbədə deyil

    final (t2, _) = await api.authenticate(register: true, username: 'moderator', password: 'uzun-sinaq-sifresi');
    api.token = t2;
    expect(() => api.decide(created.id, 'rejected', ''), throwsA(isA<ApiException>()));
    await api.decide(created.id, 'approved', '');
    final demo = (await api.offers(q: 'iskender kabab')).firstWhere((o) => o.isDemo);
    final cmp = (await api.compare(demo.id)).items.map((o) => o.price).toList();
    expect(cmp.length, 2);
    expect(cmp[0] <= cmp[1], isTrue);
    expect((await api.offers()).length, all.length + 1);
    expect((await api.offers(seller: 'satici')).single.id, created.id);
    expect(() => api.social('google', 'x' * 30), throwsA(isA<ApiException>()));

    // satıcı: təsdiq bildirişi, redaktə → yenidən gözləmə
    api.token = t1;
    expect(await api.unread(), 1);
    final n = await api.notifications();
    expect(n.first.type, 'offer_approved');
    await api.readAll();
    expect(await api.unread(), 0);
    final edited = await api.updateOffer(created.id, {'price': 75});
    expect(edited.price, 75);
    expect(edited.state.name, 'pending');
  });

  test('demo: çoxdilli axtarış, indi açıq, xəritə sahəsi', () async {
    final api = demoApi();
    expect(await api.offers(q: 'doner'), isNotEmpty);
    expect(await api.offers(q: 'kebab'), isNotEmpty); // ingiliscə / türkcə adlar
    expect(await api.offers(q: 'хостел'), isNotEmpty); // rusca
    final open = await api.offers(openNow: true);
    expect(open.every((o) => o.openNow == true), isTrue);
    final box = await api.offers(bbox: '41.03,28.97,41.05,29.00');
    expect(box, isNotEmpty);
    expect(box.every((o) => o.lat! >= 41.03 && o.lat! <= 41.05 && o.lon! >= 28.97 && o.lon! <= 29.0), isTrue);
  });

  test('demo: reytinq, sorğu (TEST avtomatik cavab), admin', () async {
    final api = demoApi();
    final (t, _) = await api.authenticate(register: true, username: 'turist', password: 'uzun-sinaq-sifresi');
    api.token = t;
    final o = (await api.offers(q: 'hostel')).first;
    expect(() => api.rate(o.id, 0, ''), throwsA(isA<ApiException>()));
    final r = await api.rate(o.id, 4, 'Yaxşı');
    expect((r.avg, r.count), (4.0, 1));
    expect((await api.offer(o.id)).ratingAvg, 4.0);
    expect((await api.ratings(o.id)).items.single.mine, isTrue);
    await api.deleteRating(o.id, r.items.single.id);
    expect((await api.ratings(o.id)).count, 0);

    expect(() => api.sendRequest(o.id, {'quantity': 0}), throwsA(isA<ApiException>()));
    final req = await api.sendRequest(o.id, {'date': '2027-01-10', 'quantity': 2, 'contact': 'otel'});
    expect(req.status, 'new');
    await Future<void>.delayed(const Duration(milliseconds: 50));
    final mine = await api.myRequests();
    expect(mine.single.status, 'accepted');
    expect((await api.notifications()).first.type, 'request_status');
    await api.setRequestStatus(req.id, 'cancelled');
    expect((await api.myRequests()).single.status, 'cancelled');

    final stats = await api.adminStats();
    expect(stats['testOffers'], greaterThan(300));
    expect(stats['requests'], 1);
    final users = await api.adminUsers('');
    expect(users.single.username, 'turist');
    expect(() => api.setRole(users.single.id, 'user'), throwsA(isA<ApiException>())); // öz rolu
  });

  test('demo: ağıllı axtarış 4 dildə', () async {
    final api = demoApi();
    currentLang = 'az';
    var p = await api.parse('Taksimdə ucuz hostel');
    expect(p.sub, 'hostel');
    expect(p.area?.name, 'Taksim');
    expect(p.sort, 'price');
    expect(p.total, greaterThan(0));
    p = await api.parse('300 liradan ucuz dönər');
    expect((p.sub, p.maxPrice), ('doner', 300.0));
    currentLang = 'en';
    p = await api.parse('cheap kebab open now');
    expect(p.openNow, isTrue);
    currentLang = 'ru';
    p = await api.parse('хостел рядом');
    expect((p.sub, p.near), ('hostel', true));
    currentLang = 'tr';
    p = await api.parse('Kadıköy berber');
    expect(p.area?.name, 'Kadıköy');
  });
}
