import 'package:flutter_test/flutter_test.dart';
import 'package:vadolli/data/api.dart';
import 'package:vadolli/data/demo_backend.dart';

void main() {
  test('demo: axtarış, qeydiyyat, elan → moderasiya → yayım, müqayisə', () async {
    final api = VadolliApi(baseUrl: 'http://demo', client: DemoBackend().client);
    expect((await api.meta()).categories.length, 6);
    expect((await api.offers()).length, 8);
    expect((await api.offers(q: 'shalvar qisaltma')).single.name, 'Məhəllə dərzisi');
    expect((await api.offers(q: 'qutab seyyar')).single.name, 'Səyyar qutabçı');

    final (t1, _) = await api.authenticate(register: true, username: 'satici', password: 'uzun-sinaq-sifresi');
    api.token = t1;
    final created = await api.createOffer({'name': 'Test', 'category': 'yemek', 'service': 'Toyuq dönər', 'price': 70,
      'unit': 'porsiya', 'area': 'Fatih', 'kind': 'Sabit', 'photo': null});
    expect((await api.queue()).where((o) => o.id == created.id), isEmpty); // öz elanı növbədə deyil

    final (t2, _) = await api.authenticate(register: true, username: 'moderator', password: 'uzun-sinaq-sifresi');
    api.token = t2;
    expect(() => api.decide(created.id, 'rejected', ''), throwsA(isA<ApiException>()));
    await api.decide(created.id, 'approved', '');
    final demo = (await api.offers(q: 'toyuq doner')).firstWhere((o) => o.isDemo);
    expect((await api.compare(demo.id)).items.map((o) => o.price), [79, 95]);
    expect((await api.offers()).length, 9);
  });
}
