import 'dart:math' as math;

class GeoPoint {
  const GeoPoint(this.lat, this.lon);
  final double lat, lon;
}

/// Düz xətt üzrə məsafə (Haversine), metr. Alıcının mövqeyi serverə göndərilmir.
int distanceMeters(GeoPoint a, GeoPoint b) {
  double rad(double x) => x * math.pi / 180;
  final dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  final h = math.pow(math.sin(dLat / 2), 2) +
      math.cos(rad(a.lat)) * math.cos(rad(b.lat)) * math.pow(math.sin(dLon / 2), 2);
  return (6371000 * 2 * math.asin(math.sqrt(math.min(1, h.toDouble())))).round();
}

String formatDistance(num m) =>
    m >= 1000 ? '${(m / 1000).toStringAsFixed(1).replaceAll('.', ',')} km' : '${m.round()} m';

Uri mapUri(double lat, double lon) =>
    Uri.parse('https://www.openstreetmap.org/?mlat=$lat&mlon=$lon#map=17/$lat/$lon');

/// Marşrut: Google Maps (tətbiq və ya sayt). Başlanğıcı xəritə tətbiqi cihazda özü müəyyən edir.
Uri directionsUri(double lat, double lon, {String mode = 'walking'}) =>
    Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$lat,$lon&travelmode=$mode');

/// Piyada təxmini vaxt, dəqiqə (~4,8 km/saat, düz xətt × 1,3).
int walkMinutes(num m) => (m * 1.3 / 80).round().clamp(1, 100000);

const radiiKm = [0.5, 1.0, 2.0, 5.0, 10.0, 25.0];
String radiusLabel(double km) => km < 1 ? '${(km * 1000).round()} m' : '${km.round()} km';

/// İstanbul mərkəzi (Sultanahmet–Eminönü).
const istanbulCenter = GeoPoint(41.0136, 28.9790);

/// Xəritə sahəsi serverə 2 onluq dəqiqliklə (~1 km) gedir — dəqiq baxış nöqtəsi yox.
String roundedBbox(double south, double west, double north, double east) {
  String f(double n, bool up) => ((up ? (n * 100).ceil() : (n * 100).floor()) / 100).toStringAsFixed(2);
  return [f(south, false), f(west, false), f(north, true), f(east, true)].join(',');
}

/// Rayon mərkəzi ətrafında ~[km] pəncərə (səsli axtarışda "Taksimdə…").
String areaBbox(double lat, double lon, [double km = 2]) {
  final dLat = km / 111, dLon = km / (111 * math.cos(lat * math.pi / 180));
  return roundedBbox(lat - dLat, lon - dLon, lat + dLat, lon + dLon);
}
