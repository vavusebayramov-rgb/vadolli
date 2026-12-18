import 'package:flutter_test/flutter_test.dart';
import 'package:vadolli/data/models.dart';
import 'package:vadolli/utils/format.dart';
import 'package:vadolli/utils/geo.dart';

void main() {
  test('qiymət formatı', () {
    expect(formatPrice(79, 'TRY'), '79 ₺');
    expect(formatPrice(45.5, 'TRY'), '45,50 ₺');
    expect(unitLabel('porsiya'), '/ porsiya');
    expect(unitLabel(''), '');
  });

  test('məsafə: Beşiktaş → Kadıköy təxminən 6 km', () {
    final d = distanceMeters(const GeoPoint(41.0431, 29.0068), const GeoPoint(40.9909, 29.0275));
    expect(d, inInclusiveRange(5500, 6500));
    expect(formatDistance(151), '151 m');
    expect(formatDistance(1900), '1,9 km');
  });

  test('Azərbaycan böyük hərfləri', () {
    expect(azUpper('Sabit'), 'SABİT');
    expect(azUpper('Bərbər'), 'BƏRBƏR');
    expect(azUpper('Fərdi'), 'FƏRDİ');
  });

  test('Offer JSON müqaviləsi', () {
    final o = Offer.fromJson({
      'id': 'a', 'name': 'X', 'category': 'yemek', 'service': 'Qutab', 'price': 45, 'currency': 'TRY',
      'unit': 'ədəd', 'area': 'Kadıköy', 'city': 'İstanbul', 'kind': 'Səyyar', 'hours': '', 'notes': '',
      'lat': null, 'lon': null, 'state': 'hidden', 'isDemo': false, 'mine': true, 'photoUrl': null,
      'createdAt': '2026-12-17T10:00:00.000Z', 'updatedAt': '2026-12-17T10:00:00.000Z',
    });
    expect(o.state, OfferState.hidden);
    expect(o.hasLocation, isFalse);
    expect(o.price, 45.0);
  });

  test('xəritə köməkçiləri: piyada vaxtı, radius, marşrut linki', () {
    expect(walkMinutes(800), 13);
    expect(walkMinutes(10), 1);
    expect(radiusLabel(0.5), '500 m');
    expect(radiusLabel(2), '2 km');
    expect(directionsUri(41.0, 29.0).toString(), contains('destination=41.0,29.0'));
  });

  test('kataloq: ad normallaşdırması və qiymət hökmü', () {
    expect(normalizeKey('İskender  KABAB (ət dönərdən)'), 'iskender kabab et donerden');
    const it = CatalogItem(name: 'Simit', unit: 'ədəd', min: 15, max: 30);
    expect(it.verdict(10), -1);
    expect(it.verdict(20), 0);
    expect(it.verdict(40), 1);
  });
}
