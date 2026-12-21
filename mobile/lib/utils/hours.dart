/// İş saatları: "09:00–22:00", "10:00–02:00" (gecəyarıdan sonra), "24 saat"; qalanı naməlum (null).
/// Həmişə İstanbul vaxtı (UTC+3) — backend/src/common/hours.ts ilə eyni qaydalar.
int istanbulMinute([DateTime? now]) {
  final u = (now ?? DateTime.now()).toUtc();
  return (u.hour * 60 + u.minute + 180) % 1440;
}

final _range = RegExp(r'^([01]\d|2[0-3]):([0-5]\d)\s*[–—-]\s*([01]\d|2[0-4]):([0-5]\d)$');

bool? isOpenAt(String hours, int minute) {
  final h = hours.trim().toLowerCase();
  if (RegExp(r'^24\s*(saat|hours?)').hasMatch(h) || h == '24/7') return true;
  final m = _range.firstMatch(h);
  if (m == null) return null;
  final open = int.parse(m[1]!) * 60 + int.parse(m[2]!);
  var close = int.parse(m[3]!) * 60 + int.parse(m[4]!);
  if (close == 0) close = 1440;
  if (open == close) return true;
  return open < close ? minute >= open && minute < close : minute >= open || minute < close;
}
