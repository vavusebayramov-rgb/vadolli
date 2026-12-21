import '../data/models.dart';
import '../l10n/l10n.dart';

String formatPrice(double price, String currency) {
  final whole = price == price.roundToDouble();
  final text = whole ? price.toStringAsFixed(0) : price.toStringAsFixed(2).replaceAll('.', ',');
  return '$text ${currency == 'TRY' ? '₺' : currency}';
}

/// Vahid adı seçilmiş dildə ("nəfər" → "person").
String unitName(String unit) => unit.isEmpty ? '' : tr(unit);
String unitLabel(String unit) => unit.isEmpty ? '' : '/ ${unitName(unit)}';
String kindLabel(String kind) => tr(kind);

String stateLabel(OfferState s) => switch (s) {
      OfferState.pending => tr('Yoxlama gözləyir'),
      OfferState.approved => tr('Yayımda'),
      OfferState.rejected => tr('Rədd edilib'),
      OfferState.hidden => tr('Gizlədilib'),
    };

String requestStatusLabel(String s) => switch (s) {
      'new' => tr('Cavab gözləyir'),
      'accepted' => tr('Qəbul edildi'),
      'declined' => tr('İmtina edildi'),
      'cancelled' => tr('Ləğv edildi'),
      _ => s,
    };

const _months = {
  'az': ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'],
  'en': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  'tr': ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  'ru': ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
};

String formatDate(DateTime d) {
  final l = d.toLocal();
  String two(int n) => n.toString().padLeft(2, '0');
  return '${l.day} ${_months[currentLang]![l.month - 1]}, ${two(l.hour)}:${two(l.minute)}';
}

/// Böyük hərf: Azərbaycan/Türk dilində i → İ.
String upper(String s) => currentLang == 'az' || currentLang == 'tr' ? azUpper(s) : s.toUpperCase();

/// Azərbaycan dilində böyük hərf: i → İ (Dart-ın toUpperCase-i i → I edir).
String azUpper(String s) => s.replaceAll('i', 'İ').toUpperCase();
