import '../data/models.dart';

String formatPrice(double price, String currency) {
  final whole = price == price.roundToDouble();
  final text = whole ? price.toStringAsFixed(0) : price.toStringAsFixed(2).replaceAll('.', ',');
  return '$text ${currency == 'TRY' ? '₺' : currency}';
}

String unitLabel(String unit) => unit.isEmpty ? '' : '/ $unit';

const stateLabels = {
  OfferState.pending: 'Yoxlama gözləyir',
  OfferState.approved: 'Yayımda',
  OfferState.rejected: 'Rədd edilib',
  OfferState.hidden: 'Gizlədilib',
};

const _months = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];

String formatDate(DateTime d) {
  final l = d.toLocal();
  String two(int n) => n.toString().padLeft(2, '0');
  return '${l.day} ${_months[l.month - 1]}, ${two(l.hour)}:${two(l.minute)}';
}

/// Azərbaycan dilində böyük hərf: i → İ (Dart-ın toUpperCase-i i → I edir).
String azUpper(String s) => s.replaceAll('i', 'İ').toUpperCase();
