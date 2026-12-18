import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../utils/geo.dart';
import '../widgets/common.dart';
import 'auth_sheet.dart';

Future<T?> _sheet<T>(BuildContext context, Widget Function(BuildContext) builder) => showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(ctx).bottom),
        child: builder(ctx),
      ),
    );

Future<void> showOfferDetail(BuildContext context, Offer offer) =>
    _sheet(context, (_) => _OfferDetail(offer: offer));

class _OfferDetail extends StatelessWidget {
  const _OfferDetail({required this.offer});
  final Offer offer;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final cat = app.meta?.category(offer.category);
    final distance = app.distanceTo(offer);
    final fav = app.isFavorite(offer.id);
    final canCompare = offer.unit.isNotEmpty && offer.state == OfferState.approved;
    final item = app.meta?.itemFor(offer.category, offer.sub, offer.service, offer.unit);
    final group = offer.sub.isEmpty ? null : app.meta?.group(offer.category, offer.sub);

    Widget fact(IconData icon, String label, String value) => ListTile(
          dense: true,
          leading: Icon(icon, color: scheme.onSurfaceVariant),
          title: Text(label, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
          trailing: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 200),
            child: Text(value, textAlign: TextAlign.right, style: const TextStyle(fontWeight: FontWeight.w600)),
          ),
        );

    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      maxChildSize: 0.95,
      builder: (ctx, scroll) => Column(children: [
        Expanded(
          child: ListView(controller: scroll, padding: const EdgeInsets.fromLTRB(VSpace.s5, 0, VSpace.s5, VSpace.s5), children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(VRadius.lg),
              child: AspectRatio(aspectRatio: 16 / 9, child: PhotoOrIcon(url: app.api.assetUrl(offer.photoUrl), icon: cat?.icon, iconSize: 48)),
            ),
            const SizedBox(height: VSpace.s4),
            Wrap(spacing: VSpace.s2, children: [
              if (offer.mine) StatusBadge(offer.state),
              if (offer.isDemo) Pill(label: 'Nümunə profil', background: scheme.surfaceContainerHighest, foreground: scheme.onSurface),
            ]),
            const SizedBox(height: VSpace.s2),
            Text(offer.name, style: Theme.of(context).textTheme.headlineMedium),
            const SizedBox(height: VSpace.s1),
            Text(offer.service, style: TextStyle(fontSize: 16, color: scheme.onSurface.withValues(alpha: 0.8))),
            const SizedBox(height: VSpace.s2),
            Text.rich(TextSpan(children: [
              TextSpan(text: formatPrice(offer.price, offer.currency), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
              TextSpan(text: ' ${unitLabel(offer.unit)}', style: TextStyle(color: scheme.onSurfaceVariant)),
            ])),
            if (item != null) ...[const SizedBox(height: VSpace.s3), PriceRangeNote(item: item, price: offer.price)],
            const SizedBox(height: VSpace.s4),
            Card(
              child: Column(children: [
                fact(Icons.sell_outlined, 'Kateqoriya', [cat?.name ?? offer.category, ?group?.name].join(' · ')),
                const Divider(),
                fact(Icons.storefront_outlined, 'Fəaliyyət', offer.kind),
                const Divider(),
                fact(Icons.place_outlined, 'Ərazi', '${offer.area}, ${offer.city}'),
                if (distance != null) ...[const Divider(), fact(Icons.near_me_outlined, 'Məsafə (düz xətt)', '${formatDistance(distance)} · ~${walkMinutes(distance)} dəq piyada')],
                const Divider(),
                fact(Icons.schedule_rounded, 'İş saatları', offer.hours.isEmpty ? 'Göstərilməyib' : offer.hours),
              ]),
            ),
            if (offer.notes.isNotEmpty) ...[const SizedBox(height: VSpace.s4), Text(offer.notes)],
            const SizedBox(height: VSpace.s4),
            Wrap(spacing: VSpace.s2, runSpacing: VSpace.s2, children: [
              if (offer.hasLocation)
                FilledButton.tonalIcon(
                  onPressed: () => launchUrl(directionsUri(offer.lat!, offer.lon!), mode: LaunchMode.externalApplication),
                  icon: const Icon(Icons.directions_walk_rounded),
                  label: const Text('Yol göstər'),
                ),
              if (offer.hasLocation)
                OutlinedButton.icon(
                  onPressed: () => launchUrl(mapUri(offer.lat!, offer.lon!), mode: LaunchMode.externalApplication),
                  icon: const Icon(Icons.map_outlined),
                  label: const Text('Xəritədə aç'),
                ),
              if (!offer.mine && offer.state == OfferState.approved)
                TextButton.icon(
                  onPressed: () async {
                    Navigator.pop(context);
                    if (await requireAuth(context, 'Şikayət göndərmək üçün daxil ol.') && context.mounted) {
                      showReport(context, offer);
                    }
                  },
                  icon: const Icon(Icons.flag_outlined),
                  label: const Text('Şikayət et'),
                ),
              if (offer.mine)
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(foregroundColor: scheme.error),
                  onPressed: () => _delete(context),
                  icon: const Icon(Icons.delete_outline_rounded),
                  label: const Text('Elanı sil'),
                ),
            ]),
            const SizedBox(height: VSpace.s4),
            InfoNote(offer.isDemo
                ? 'Nümunə elan: real satıcı deyil. Qiymət İstanbul üçün təxmini aralıqdan götürülüb.'
                : 'Yenilənib: ${formatDate(offer.updatedAt)}. Məlumatın düzgünlüyünə satıcı cavabdehdir.'),
          ]),
        ),
        SafeArea(
          top: false,
          child: Container(
            padding: const EdgeInsets.fromLTRB(VSpace.s4, VSpace.s3, VSpace.s4, VSpace.s3),
            decoration: BoxDecoration(border: Border(top: BorderSide(color: scheme.outlineVariant))),
            child: Row(children: [
              IconButton.outlined(
                tooltip: fav ? 'Seçilmişlərdən çıxar' : 'Seçilmişlərə əlavə et',
                style: IconButton.styleFrom(minimumSize: const Size(52, 52), side: BorderSide(color: scheme.outlineVariant)),
                onPressed: () => app.toggleFavorite(offer.id),
                icon: Icon(fav ? Icons.favorite_rounded : Icons.favorite_border_rounded, color: fav ? const Color(0xFFD93A3A) : null),
              ),
              if (canCompare) ...[
                const SizedBox(width: VSpace.s3),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: () => _compare(context),
                    icon: const Icon(Icons.bar_chart_rounded),
                    label: const Text('Qiymətləri müqayisə et'),
                  ),
                ),
              ],
            ]),
          ),
        ),
      ]),
    );
  }

  Future<void> _compare(BuildContext context) async {
    final app = AppScope.read(context);
    try {
      final data = await app.api.compare(offer.id);
      if (!context.mounted) return;
      Navigator.pop(context);
      _sheet(context, (_) => _CompareSheet(data: data));
    } on ApiException catch (e) {
      if (context.mounted) showMessage(context, e.message, error: true);
    }
  }

  Future<void> _delete(BuildContext context) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Elan silinsin?'),
        content: const Text('Bu əməliyyat geri qaytarılmır.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Ləğv et')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Sil')),
        ],
      ),
    );
    if (ok != true || !context.mounted) return;
    final app = AppScope.read(context);
    try {
      await app.api.deleteOffer(offer.id);
      app.bump();
      if (context.mounted) {
        Navigator.pop(context);
        showMessage(context, 'Elan silindi.');
      }
    } on ApiException catch (e) {
      if (context.mounted) showMessage(context, e.message, error: true);
    }
  }
}

class _CompareSheet extends StatelessWidget {
  const _CompareSheet({required this.data});
  final Comparison data;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final max = data.items.fold<double>(1, (m, o) => o.price > m ? o.price : m);
    return SafeArea(
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(VSpace.s5, 0, VSpace.s5, VSpace.s5), children: [
        Text('Qiymət müqayisəsi', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: VSpace.s2),
        Text(data.service, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
        Text('Eyni xidmət, eyni vahid: ${data.currency} / ${data.unit} · ucuzdan bahaya', style: TextStyle(color: scheme.onSurfaceVariant)),
        const SizedBox(height: VSpace.s4),
        if (data.items.length < 2) ...[const InfoNote('Bu vahid üzrə ikinci təklif hələ yoxdur.'), const SizedBox(height: VSpace.s3)],
        for (final (i, o) in data.items.indexed) ...[
          Container(
            padding: const EdgeInsets.all(VSpace.s3),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(VRadius.md),
              border: Border.all(color: i == 0 && data.items.length > 1 ? VColors.accent : scheme.outlineVariant),
              color: i == 0 && data.items.length > 1 ? VColors.accent.withValues(alpha: 0.08) : scheme.surface,
            ),
            child: Row(children: [
              CircleAvatar(radius: 16, backgroundColor: scheme.surfaceContainerHighest, child: Text('${i + 1}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13))),
              const SizedBox(width: VSpace.s3),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(o.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text('${o.area} · ${o.hours.isEmpty ? 'Saat göstərilməyib' : o.hours}', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
                  const SizedBox(height: VSpace.s1),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(6),
                    child: LinearProgressIndicator(value: (o.price / max).clamp(0.08, 1.0), minHeight: 6, backgroundColor: scheme.surfaceContainerHighest),
                  ),
                ]),
              ),
              const SizedBox(width: VSpace.s3),
              Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                Text(formatPrice(o.price, o.currency), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                if (i == 0 && data.items.length > 1)
                  const Pill(label: 'Ən ucuz', icon: Icons.emoji_events_outlined, background: VColors.accent, foreground: Color(0xFF3A2200)),
              ]),
            ]),
          ),
          const SizedBox(height: VSpace.s2),
        ],
        Text(data.isDemo ? 'Yalnız İstanbul nümunələri göstərilir.' : 'Yalnız moderatorun təsdiqlədiyi elanlar göstərilir.',
            style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
      ]),
    );
  }
}

Future<void> showReport(BuildContext context, Offer offer) => _sheet(context, (_) => _ReportSheet(offer: offer));

class _ReportSheet extends StatefulWidget {
  const _ReportSheet({required this.offer});
  final Offer offer;
  @override
  State<_ReportSheet> createState() => _ReportSheetState();
}

class _ReportSheetState extends State<_ReportSheet> {
  String? _category;
  final _detail = TextEditingController();
  String? _error;
  bool _busy = false;

  @override
  void dispose() {
    _detail.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_category == null) return setState(() => _error = 'Səbəbi seç.');
    setState(() { _busy = true; _error = null; });
    try {
      await AppScope.read(context).api.report(widget.offer.id, _category!, _detail.text.trim());
      if (!mounted) return;
      Navigator.pop(context);
      showMessage(context, 'Şikayət göndərildi. Moderator baxacaq.');
    } on ApiException catch (e) {
      setState(() { _error = e.message; _busy = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final cats = AppScope.of(context).meta?.reportCategories ?? const [];
    return SafeArea(
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(VSpace.s5, 0, VSpace.s5, VSpace.s5), children: [
        Text('Elandan şikayət', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: VSpace.s1),
        Text('${widget.offer.name} — ${widget.offer.service}'),
        const SizedBox(height: VSpace.s4),
        const Text('Səbəb', style: TextStyle(fontWeight: FontWeight.w600)),
        const SizedBox(height: VSpace.s2),
        SegmentedButton<String>(
          emptySelectionAllowed: true,
          showSelectedIcon: false,
          segments: [for (final c in cats) ButtonSegment(value: c, label: Text(c, textAlign: TextAlign.center))],
          selected: {?_category},
          onSelectionChanged: (s) => setState(() { _category = s.isEmpty ? null : s.first; _error = null; }),
        ),
        const SizedBox(height: VSpace.s4),
        TextField(
          controller: _detail,
          maxLength: 500,
          maxLines: 4,
          decoration: const InputDecoration(labelText: 'İzahat (istəyə görə)', helperText: 'Adın satıcıya göstərilmir.'),
        ),
        if (_error != null) ...[const SizedBox(height: VSpace.s2), InfoNote(_error!, error: true, icon: Icons.error_outline)],
        const SizedBox(height: VSpace.s4),
        FilledButton(onPressed: _busy ? null : _submit, child: const Text('Şikayəti göndər')),
      ]),
    );
  }
}
