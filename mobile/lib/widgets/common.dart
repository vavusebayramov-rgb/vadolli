import 'package:material_ui/material_ui.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';

/// Backend ikon açarı → Material ikon (veb tərəf eyni açarları lucide ilə xəritələyir).
IconData categoryIcon(String? key) => switch (key) {
      'restaurant' => Icons.restaurant_rounded,
      'cafe' => Icons.local_cafe_rounded,
      'hotel' => Icons.hotel_rounded,
      'directions_bus' => Icons.directions_bus_rounded,
      'tour' => Icons.tour_rounded,
      'museum' => Icons.museum_rounded,
      'spa' => Icons.spa_rounded,
      'content_cut' => Icons.content_cut_rounded,
      'medical_services' => Icons.medical_services_rounded,
      'local_pharmacy' => Icons.local_pharmacy_rounded,
      'sim_card' => Icons.sim_card_rounded,
      'currency_exchange' => Icons.currency_exchange_rounded,
      'redeem' => Icons.redeem_rounded,
      'checkroom' => Icons.checkroom_rounded,
      'shopping_basket' => Icons.shopping_basket_rounded,
      'luggage' => Icons.luggage_rounded,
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
    return Pill(label: stateLabel(state), background: bg, foreground: fg);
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

/// "İstanbulda adi qiymət: 200–350 ₺" və elanın qiymətinin bu aralığa nisbəti.
class PriceRangeNote extends StatelessWidget {
  const PriceRangeNote({super.key, required this.item, this.price});
  final CatalogItem item;
  final double? price;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final v = price == null ? null : item.verdict(price!);
    final (label, bg, fg) = switch (v) {
      -1 => (tr('Adi aralıqdan ucuzdur'), VColors.successBg, VColors.success),
      1 => (tr('Adi aralıqdan bahadır'), VColors.warningBg, VColors.warning),
      0 => (tr('Adi aralıqdadır'), scheme.surface, scheme.onSurfaceVariant),
      _ => ('', scheme.surface, scheme.onSurfaceVariant),
    };
    return Container(
      padding: const EdgeInsets.all(VSpace.s3),
      decoration: BoxDecoration(color: scheme.surfaceContainerHighest, borderRadius: BorderRadius.circular(VRadius.md)),
      child: Wrap(spacing: VSpace.s2, runSpacing: VSpace.s1, crossAxisAlignment: WrapCrossAlignment.center, children: [
        Icon(Icons.insights_rounded, size: 18, color: scheme.primary),
        Text.rich(TextSpan(children: [
          TextSpan(text: '${tr('İstanbulda adi qiymət:')} '),
          TextSpan(text: '${formatPrice(item.min, 'TRY')} – ${formatPrice(item.max, 'TRY')}', style: const TextStyle(fontWeight: FontWeight.w800)),
          if (item.unit.isNotEmpty) TextSpan(text: ' ${unitLabel(item.unit)}'),
        ])),
        if (label.isNotEmpty)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: VSpace.s2, vertical: 2),
            decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(VRadius.full)),
            child: Text(label, style: TextStyle(color: fg, fontWeight: FontWeight.w700, fontSize: 12)),
          ),
      ]),
    );
  }
}

/// Sınaq obyekti nişanı: real satıcı deyil.
class TestBadge extends StatelessWidget {
  const TestBadge({super.key});
  @override
  Widget build(BuildContext context) => Tooltip(
        message: tr('Sınaq məlumatı: real satıcı deyil'),
        child: const Pill(label: 'TEST', background: Color(0xFFFFE8B0), foreground: Color(0xFF6B4A00), icon: Icons.science_outlined),
      );
}

/// İndi açıqdır / bağlıdır (iş saatı İstanbul vaxtı ilə).
class OpenBadge extends StatelessWidget {
  const OpenBadge(this.open, {super.key});
  final bool open;
  @override
  Widget build(BuildContext context) => open
      ? Pill(label: tr('Açıqdır'), background: VColors.successBg, foreground: VColors.success, icon: Icons.schedule_rounded)
      : Pill(label: tr('Bağlıdır'), background: VColors.neutralBg, foreground: VColors.neutral, icon: Icons.schedule_rounded);
}

class RatingBadge extends StatelessWidget {
  const RatingBadge({super.key, required this.avg, required this.count});
  final double avg;
  final int count;
  @override
  Widget build(BuildContext context) => Semantics(
        label: tr('Reytinq {avg} / 5 ({n} rəy)', {'avg': avg.toStringAsFixed(1), 'n': count}),
        child: ExcludeSemantics(
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.star_rounded, size: 16, color: Color(0xFFE8A200)),
            const SizedBox(width: 2),
            Text(avg.toStringAsFixed(1), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
            Text(' ($count)', style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 12)),
          ]),
        ),
      );
}

/// Ulduz seçimi / göstərilməsi.
class StarsRow extends StatelessWidget {
  const StarsRow({super.key, required this.value, this.onChanged, this.size = 20});
  final int value;
  final ValueChanged<int>? onChanged;
  final double size;
  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        for (var i = 1; i <= 5; i++)
          onChanged == null
              ? Icon(i <= value ? Icons.star_rounded : Icons.star_outline_rounded, size: size, color: const Color(0xFFE8A200))
              : IconButton(
                  tooltip: tr('{n} ulduz', {'n': i}),
                  onPressed: () => onChanged!(i),
                  icon: Icon(i <= value ? Icons.star_rounded : Icons.star_outline_rounded, size: size, color: const Color(0xFFE8A200)),
                ),
      ]);
}

/// Dil seçimi (az · en · tr · ru).
Future<void> showLanguageSheet(BuildContext context) => showModalBottomSheet(
      context: context,
      builder: (ctx) {
        final app = AppScope.read(context);
        return SafeArea(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Padding(
              padding: const EdgeInsets.all(VSpace.s4),
              child: Text(tr('Dil'), style: Theme.of(ctx).textTheme.titleMedium),
            ),
            for (final (code, name, flag) in kLangs)
              ListTile(
                leading: Text(flag, style: const TextStyle(fontSize: 24)),
                title: Text(name),
                trailing: app.lang == code ? Icon(Icons.check_rounded, color: Theme.of(ctx).colorScheme.primary) : null,
                onTap: () {
                  Navigator.pop(ctx);
                  app.setLang(code);
                },
              ),
            const SizedBox(height: VSpace.s2),
          ]),
        );
      },
    );
