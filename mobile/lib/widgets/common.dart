import 'package:material_ui/material_ui.dart';
import '../data/models.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';

/// Backend ikon açarı → Material ikon (veb tərəf eyni açarları lucide ilə xəritələyir).
IconData categoryIcon(String? key) => switch (key) {
      'restaurant' => Icons.restaurant_rounded,
      'content_cut' => Icons.content_cut_rounded,
      'local_pharmacy' => Icons.local_pharmacy_rounded,
      'shopping_basket' => Icons.shopping_basket_rounded,
      'checkroom' => Icons.checkroom_rounded,
      'directions_car' => Icons.directions_car_rounded,
      _ => Icons.storefront_rounded,
    };

class StatusBadge extends StatelessWidget {
  const StatusBadge(this.state, {super.key});
  final OfferState state;

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (state) {
      OfferState.pending => (VColors.warningBg, VColors.warning),
      OfferState.approved => (VColors.successBg, VColors.success),
      OfferState.rejected => (VColors.dangerBg, VColors.danger),
      OfferState.hidden => (VColors.neutralBg, VColors.neutral),
    };
    return Pill(label: stateLabels[state]!, background: bg, foreground: fg);
  }
}

class Pill extends StatelessWidget {
  const Pill({super.key, required this.label, required this.background, required this.foreground, this.icon});
  final String label;
  final Color background, foreground;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: VSpace.s2, vertical: 3),
        decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(VRadius.full)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (icon != null) ...[Icon(icon, size: 14, color: foreground), const SizedBox(width: 4)],
          Text(label, style: TextStyle(color: foreground, fontSize: 12, fontWeight: FontWeight.w700)),
        ]),
      );
}

class PhotoOrIcon extends StatelessWidget {
  const PhotoOrIcon({super.key, required this.url, required this.icon, this.iconSize = 36});
  final String? url;
  final String? icon;
  final double iconSize;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final placeholder = Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [scheme.primaryContainer.withValues(alpha: 0.6), scheme.surfaceContainerHighest],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      alignment: Alignment.center,
      child: Icon(categoryIcon(icon), size: iconSize, color: scheme.primary),
    );
    if (url == null) return placeholder;
    if (url!.startsWith('data:')) {
      return Image.memory(UriData.parse(url!).contentAsBytes(), fit: BoxFit.cover, errorBuilder: (_, _, _) => placeholder);
    }
    return Image.network(
      url!,
      fit: BoxFit.cover,
      errorBuilder: (_, _, _) => placeholder,
      loadingBuilder: (_, child, p) => p == null ? child : placeholder,
    );
  }
}

class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.icon, required this.title, this.text, this.action});
  final IconData icon;
  final String title;
  final String? text;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: VSpace.s6, vertical: VSpace.s12),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        CircleAvatar(radius: 32, backgroundColor: scheme.primaryContainer, child: Icon(icon, size: 28, color: scheme.primary)),
        const SizedBox(height: VSpace.s4),
        Text(title, style: Theme.of(context).textTheme.titleMedium, textAlign: TextAlign.center),
        if (text != null) ...[
          const SizedBox(height: VSpace.s2),
          Text(text!, textAlign: TextAlign.center, style: TextStyle(color: scheme.onSurfaceVariant)),
        ],
        if (action != null) ...[const SizedBox(height: VSpace.s4), action!],
      ]),
    );
  }
}

class InfoNote extends StatelessWidget {
  const InfoNote(this.text, {super.key, this.icon = Icons.info_outline_rounded, this.error = false});
  final String text;
  final IconData icon;
  final bool error;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final fg = error ? scheme.error : scheme.onSurface.withValues(alpha: 0.8);
    return Container(
      padding: const EdgeInsets.all(VSpace.s3),
      decoration: BoxDecoration(
        color: error ? scheme.error.withValues(alpha: 0.1) : scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(VRadius.md),
      ),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(icon, size: 18, color: error ? scheme.error : scheme.primary),
        const SizedBox(width: VSpace.s3),
        Expanded(child: Text(text, style: TextStyle(color: fg, fontSize: 14))),
      ]),
    );
  }
}

void showMessage(BuildContext context, String text, {bool error = false}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(
      content: Text(text),
      backgroundColor: error ? Theme.of(context).colorScheme.error : null,
    ));
}
