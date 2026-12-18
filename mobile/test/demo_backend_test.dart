import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:vadolli/data/api.dart';
import 'package:vadolli/data/demo_backend.dart';

void main() {
  test('demo: kataloq, axtarış, qeydiyyat, elan → moderasiya → yayım, müqayisə', () async {
    final api = VadolliApi(baseUrl: 'http://demo', client: DemoBackend(File('assets/istanbul_catalog.json').readAsStringSync()).client);
    final meta = await api.meta();
    expect(meta.categories.length, greaterThan(15));
    expect(meta.groups('yemek').map((g) => g.name), contains('Dönər'));
    expect(meta.group('yemek', 'doner')!.items.map((i) => i.name), contains('İskender kabab (ət dönərdən)'));
    final all = await api.offers();
    expect(all.length, greaterThan(300));
    expect(all.every((o) => o.hasLocation), isTrue);
    expect((await api.offers(q: 'shalvar qisaltma')).first.service, 'Şalvar qısaltma');
    expect(await api.offers(q: 'iskender'), isNotEmpty);
    final doner = await api.offers(category: 'yemek', sub: 'doner');
    expect(doner.length, greaterThan(20));
    expect(doner.every((o) => o.sub == 'doner'), isTrue);

    final it = meta.itemFor('yemek', 'doner', doner.first.service, doner.first.unit);
    expect(it, isNotNull);
    expect(it!.verdict(doner.first.price), 0);

    final (t1, _) = await api.authenticate(register: true, username: 'satici', password: 'uzun-sinaq-sifresi');
    api.token = t1;
    final created = await api.createOffer({'name': 'Test', 'category': 'yemek', 'sub': 'doner', 'service': 'Toyuq dönər', 'price': 70,
      'unit': 'porsiya', 'area': 'Fatih', 'kind': 'Sabit', 'photo': null});
    expect(created.sub, 'doner');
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
    expect(() => api.social('google', 'x' * 30), throwsA(isA<ApiException>()));
  });
}
