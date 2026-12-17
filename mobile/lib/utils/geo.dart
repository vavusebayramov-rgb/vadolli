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
