import 'package:material_ui/material_ui.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../utils/geo.dart';
import 'common.dart';

/// Üfüqi kart: kiçik ekranda siyahını sürətli gözdən keçirmək üçün.
class OfferCard extends StatelessWidget {
  const OfferCard({super.key, required this.offer, required this.onTap, this.showState = false});
  final Offer offer;
  final VoidCallback onTap;
  final bool showState;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final cat = app.meta?.category(offer.category);
    final distance = app.distanceTo(offer);
    final fav = app.isFavorite(offer.id);
    final muted = TextStyle(color: scheme.onSurfaceVariant, fontSize: 13);

    return Semantics(
      button: true,
      label: '${offer.isDemo ? 'TEST, ' : ''}${offer.name}, ${app.meta?.serviceLabel(offer) ?? offer.service}, ${formatPrice(offer.price, offer.currency)}',
      child: Card(
        child: InkWell(
          onTap: onTap,
          child: IntrinsicHeight(
            child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              SizedBox(
                width: 112,
                child: Stack(fit: StackFit.expand, children: [
                  PhotoOrIcon(url: app.api.assetUrl(offer.photoUrl), icon: cat?.icon, iconSize: 32),
                  if (showState || offer.isDemo)
                    Positioned(
                      left: 6,
                      top: 6,
                      child: showState
                          ? StatusBadge(offer.state)
                          : const TestBadge(),
                    ),
                ]),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(VSpace.s3, VSpace.s3, 0, VSpace.s3),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('${upper(cat?.label ?? offer.category)} · ${upper(kindLabel(offer.kind))}',
                        style: muted.copyWith(fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 0.5)),
                    const SizedBox(height: 2),
                    Text(offer.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: Theme.of(context).textTheme.titleMedium),
                    Text(app.meta?.serviceLabel(offer) ?? offer.service, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: scheme.onSurface.withValues(alpha: 0.8))),
                    const SizedBox(height: VSpace.s1),
                    Text.rich(TextSpan(children: [
                      TextSpan(text: formatPrice(offer.price, offer.currency), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                      TextSpan(text: ' ${unitLabel(offer.unit)}', style: muted),
                    ])),
                    if (offer.ratingAvg != null || offer.openNow != null) ...[
                      const SizedBox(height: VSpace.s1),
                      Wrap(spacing: VSpace.s2, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: [
                        if (offer.openNow != null) OpenBadge(offer.openNow!),
                        if (offer.ratingAvg != null) RatingBadge(avg: offer.ratingAvg!, count: offer.ratingCount),
                      ]),
                    ],
                    const SizedBox(height: VSpace.s1),
                    Row(children: [
                      Icon(Icons.place_outlined, size: 16, color: scheme.onSurfaceVariant),
                      const SizedBox(width: 4),
                      Flexible(child: Text(offer.area, maxLines: 1, overflow: TextOverflow.ellipsis, style: muted)),
                      if (distance != null) ...[
                        const SizedBox(width: VSpace.s2),
                        Icon(Icons.near_me_outlined, size: 15, color: scheme.onSurfaceVariant),
                        const SizedBox(width: 2),
                        Text(formatDistance(distance), style: muted),
                      ],
                    ]),
                  ]),
                ),
              ),
              IconButton(
                tooltip: fav ? tr('Seçilmişlərdən çıxar') : tr('Seçilmişlərə əlavə et'),
                onPressed: () => app.toggleFavorite(offer.id),
                icon: Icon(fav ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                    color: fav ? const Color(0xFFD93A3A) : scheme.onSurfaceVariant),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

class OfferCardSkeleton extends StatelessWidget {
  const OfferCardSkeleton({super.key});
  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme.surfaceContainerHighest;
    Widget bar(double w, double h) => Container(width: w, height: h, decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(6)));
    return Card(
      child: SizedBox(
        height: 124,
        child: Row(children: [
          Container(width: 112, color: c),
          Padding(
            padding: const EdgeInsets.all(VSpace.s3),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
              bar(80, 10), bar(150, 16), bar(110, 12), bar(70, 18),
            ]),
          ),
        ]),
      ),
    );
  }
}
