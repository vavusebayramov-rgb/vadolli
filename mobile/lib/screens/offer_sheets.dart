import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../utils/geo.dart';
import '../widgets/common.dart';
import 'auth_sheet.dart';
import 'offer_form_screen.dart';
import 'seller_screen.dart';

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

/// Elanı id ilə açır (bildirişdən keçid).
Future<void> openOfferById(BuildContext context, String id) async {
  try {
    final o = await AppScope.read(context).api.offer(id);
    if (context.mounted) await showOfferDetail(context, o);
  } on ApiException catch (e) {
    if (context.mounted) showMessage(context, e.message, error: true);
  }
}

class _OfferDetail extends StatefulWidget {
  const _OfferDetail({required this.offer});
  final Offer offer;
  @override
  State<_OfferDetail> createState() => _OfferDetailState();
}

class _OfferDetailState extends State<_OfferDetail> {
  late Offer offer = widget.offer;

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
    final hasContact = offer.phone.isNotEmpty || offer.whatsapp.isNotEmpty || offer.website.isNotEmpty;

    Widget fact(IconData icon, String label, String value, {VoidCallback? onTap}) => ListTile(
          dense: true,
          onTap: onTap,
          leading: Icon(icon, color: scheme.onSurfaceVariant),
          title: Text(label, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
          trailing: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 210),
            child: Text(value,
                textAlign: TextAlign.right,
                style: TextStyle(fontWeight: FontWeight.w600, color: onTap == null ? null : scheme.primary)),
          ),
        );

    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.88,
      maxChildSize: 0.95,
      builder: (ctx, scroll) => Column(children: [
        Expanded(
          child: ListView(controller: scroll, padding: const EdgeInsets.fromLTRB(VSpace.s5, 0, VSpace.s5, VSpace.s5), children: [
            if (offer.isDemo) ...[
              Container(
                padding: const EdgeInsets.all(VSpace.s3),
                decoration: BoxDecoration(color: const Color(0xFFFFF3D6), borderRadius: BorderRadius.circular(VRadius.md)),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Icon(Icons.science_outlined, color: Color(0xFF6B4A00), size: 20),
                  const SizedBox(width: VSpace.s2),
                  Expanded(
                    child: Text.rich(TextSpan(style: const TextStyle(color: Color(0xFF4A3300)), children: [
                      const TextSpan(text: 'TEST · ', style: TextStyle(fontWeight: FontWeight.w800)),
                      TextSpan(text: tr('Sınaq obyekti: real satıcı deyil. Qiymət İstanbul üçün təxmini aralıqdan götürülüb.')),
                    ])),
                  ),
                ]),
              ),
              const SizedBox(height: VSpace.s3),
            ],
            ClipRRect(
              borderRadius: BorderRadius.circular(VRadius.lg),
              child: AspectRatio(aspectRatio: 16 / 9, child: PhotoOrIcon(url: app.api.assetUrl(offer.photoUrl), icon: cat?.icon, iconSize: 48)),
            ),
            const SizedBox(height: VSpace.s4),
            Wrap(spacing: VSpace.s2, runSpacing: VSpace.s1, crossAxisAlignment: WrapCrossAlignment.center, children: [
              if (offer.mine) StatusBadge(offer.state),
              if (offer.isDemo) const TestBadge(),
              if (offer.openNow != null) OpenBadge(offer.openNow!),
              if (offer.ratingAvg != null) RatingBadge(avg: offer.ratingAvg!, count: offer.ratingCount),
            ]),
            const SizedBox(height: VSpace.s2),
            Text(offer.name, style: Theme.of(context).textTheme.headlineMedium),
            const SizedBox(height: VSpace.s1),
            Text(app.meta?.serviceLabel(offer) ?? offer.service, style: TextStyle(fontSize: 16, color: scheme.onSurface.withValues(alpha: 0.8))),
            const SizedBox(height: VSpace.s2),
            Text.rich(TextSpan(children: [
              TextSpan(text: formatPrice(offer.price, offer.currency), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
              TextSpan(text: ' ${unitLabel(offer.unit)}', style: TextStyle(color: scheme.onSurfaceVariant)),
            ])),
            if (item != null) ...[const SizedBox(height: VSpace.s3), PriceRangeNote(item: item, price: offer.price)],
            const SizedBox(height: VSpace.s4),
            Card(
              child: Column(children: [
                fact(Icons.sell_outlined, tr('Kateqoriya'), [cat?.label ?? offer.category, ?group?.label].join(' · ')),
                const Divider(),
                fact(Icons.storefront_outlined, tr('Fəaliyyət'), kindLabel(offer.kind)),
                const Divider(),
                fact(Icons.place_outlined, tr('Ərazi'), '${offer.area}, ${offer.city}'),
                if (distance != null) ...[
                  const Divider(),
                  fact(Icons.near_me_outlined, tr('Məsafə'),
                      '${formatDistance(distance)} ${tr('(düz xətt · ~{n} dəq piyada)', {'n': walkMinutes(distance)})}'),
                ],
                const Divider(),
                fact(Icons.schedule_rounded, tr('İş saatları'), offer.hours.isEmpty ? tr('Göstərilməyib') : tr(offer.hours)),
                if (offer.seller != null) ...[
                  const Divider(),
                  fact(Icons.person_outline_rounded, tr('Satıcı'), '@${offer.seller} · ${tr('bütün elanları')}', onTap: () {
                    Navigator.pop(context);
                    Navigator.push(context, MaterialPageRoute(builder: (_) => SellerScreen(username: offer.seller!)));
                  }),
                ],
              ]),
            ),
            if (offer.notes.isNotEmpty && !offer.isDemo) ...[const SizedBox(height: VSpace.s4), Text(offer.notes)],
            if (hasContact) ...[
              const SizedBox(height: VSpace.s4),
              Wrap(spacing: VSpace.s2, runSpacing: VSpace.s2, children: [
                if (offer.phone.isNotEmpty)
                  FilledButton.tonalIcon(
                    onPressed: () => launchUrl(Uri.parse('tel:${offer.phone.replaceAll(RegExp(r'[^+0-9]'), '')}')),
                    icon: const Icon(Icons.call_rounded),
                    label: Text(tr('Zəng et')),
                  ),
                if (offer.whatsapp.isNotEmpty)
                  FilledButton.tonalIcon(
                    onPressed: () => launchUrl(Uri.parse('https://wa.me/${offer.whatsapp.replaceAll(RegExp(r'[^0-9]'), '')}'),
                        mode: LaunchMode.externalApplication),
                    icon: const Icon(Icons.chat_rounded),
                    label: const Text('WhatsApp'),
                  ),
                if (offer.website.isNotEmpty)
                  OutlinedButton.icon(
                    onPressed: () => launchUrl(Uri.parse(offer.website), mode: LaunchMode.externalApplication),
                    icon: const Icon(Icons.language_rounded),
                    label: Text(tr('Sayt')),
                  ),
              ]),
            ],
            const SizedBox(height: VSpace.s4),
            Wrap(spacing: VSpace.s2, runSpacing: VSpace.s2, children: [
              if (offer.hasLocation)
                FilledButton.tonalIcon(
                  onPressed: () => launchUrl(directionsUri(offer.lat!, offer.lon!), mode: LaunchMode.externalApplication),
                  icon: const Icon(Icons.directions_walk_rounded),
                  label: Text(tr('Yol göstər')),
                ),
              if (offer.hasLocation)
                OutlinedButton.icon(
                  onPressed: () => launchUrl(mapUri(offer.lat!, offer.lon!), mode: LaunchMode.externalApplication),
                  icon: const Icon(Icons.map_outlined),
                  label: Text(tr('Xəritədə aç')),
                ),
              if (!offer.mine && offer.state == OfferState.approved)
                OutlinedButton.icon(
                  onPressed: () async {
                    if (await requireAuth(context, tr('Sorğu göndərmək üçün hesabına daxil ol.')) && context.mounted) {
                      _sheet(context, (_) => _RequestSheet(offer: offer));
                    }
                  },
                  icon: const Icon(Icons.event_available_rounded),
                  label: Text(tr('Rezervasiya / sifariş')),
                ),
              if (!offer.mine && offer.state == OfferState.approved)
                TextButton.icon(
                  onPressed: () async {
                    Navigator.pop(context);
                    if (await requireAuth(context, tr('Şikayət göndərmək üçün daxil ol.')) && context.mounted) {
                      showReport(context, offer);
                    }
                  },
                  icon: const Icon(Icons.flag_outlined),
                  label: Text(tr('Şikayət et')),
                ),
              if (offer.mine)
                OutlinedButton.icon(
                  onPressed: () async {
                    final nav = Navigator.of(context);
                    final saved = await nav.push<bool>(MaterialPageRoute(builder: (_) => OfferFormScreen(edit: offer)));
                    if (saved == true && context.mounted) {
                      nav.pop();
                      showMessage(context, tr('Dəyişiklik göndərildi. Moderator təsdiqindən sonra yenidən görünəcək.'));
                    }
                  },
                  icon: const Icon(Icons.edit_outlined),
                  label: Text(tr('Redaktə et')),
                ),
              if (offer.mine)
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(foregroundColor: scheme.error),
                  onPressed: () => _delete(context),
                  icon: const Icon(Icons.delete_outline_rounded),
                  label: Text(tr('Elanı sil')),
                ),
            ]),
            if (offer.state == OfferState.approved) ...[
              const SizedBox(height: VSpace.s5),
              _RatingsSection(offer: offer, onChanged: (avg, n) => setState(() => offer = offer.withRating(avg, n))),
            ],
            const SizedBox(height: VSpace.s4),
            if (!offer.isDemo) InfoNote(tr('Yenilənib: {d}. Məlumatın düzgünlüyünə satıcı cavabdehdir.', {'d': formatDate(offer.updatedAt)})),
          ]),
        ),
        SafeArea(
          top: false,
          child: Container(
            padding: const EdgeInsets.fromLTRB(VSpace.s4, VSpace.s3, VSpace.s4, VSpace.s3),
            decoration: BoxDecoration(border: Border(top: BorderSide(color: scheme.outlineVariant))),
            child: Row(children: [
              IconButton.outlined(
                tooltip: fav ? tr('Seçilmişlərdən çıxar') : tr('Seçilmişlərə əlavə et'),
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
                    label: Text(tr('Qiymətləri müqayisə et')),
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
    final ok = await confirm(context, tr('Elan silinsin? Bu əməliyyat geri qaytarılmır.'), tr('Sil'));
    if (!ok || !context.mounted) return;
    final app = AppScope.read(context);
    try {
      await app.api.deleteOffer(offer.id);
      app.bump();
      if (context.mounted) {
        Navigator.pop(context);
        showMessage(context, tr('Elan silindi.'));
      }
    } on ApiException catch (e) {
      if (context.mounted) showMessage(context, e.message, error: true);
    }
  }
}

/// Təsdiq dialoqu (geri qaytarılmayan əməldən əvvəl).
Future<bool> confirm(BuildContext context, String text, String action) async =>
    await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(text),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(tr('Ləğv et'))),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: Text(action)),
        ],
      ),
    ) ==
    true;

// ---------------- reytinq ----------------

class _RatingsSection extends StatefulWidget {
  const _RatingsSection({required this.offer, required this.onChanged});
  final Offer offer;
  final void Function(double? avg, int count) onChanged;
  @override
  State<_RatingsSection> createState() => _RatingsSectionState();
}

class _RatingsSectionState extends State<_RatingsSection> {
  Ratings? _data;
  String? _error;
  int _stars = 0;
  final _text = TextEditingController();
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final d = await AppScope.read(context).api.ratings(widget.offer.id);
      if (!mounted) return;
      final mine = d.items.where((r) => r.mine).firstOrNull;
      setState(() {
        _data = d;
        _error = null;
        if (mine != null && _stars == 0) {
          _stars = mine.stars;
          _text.text = mine.text;
        }
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  Future<void> _submit() async {
    if (_stars == 0) return showMessage(context, tr('Ulduz sayını seç (1–5).'), error: true);
    if (!await requireAuth(context, tr('Qiymətləndirmək üçün hesabına daxil ol.')) || !mounted) return;
    setState(() => _busy = true);
    try {
      final d = await AppScope.read(context).api.rate(widget.offer.id, _stars, _text.text.trim());
      if (!mounted) return;
      setState(() => _data = d);
      widget.onChanged(d.avg, d.count);
      showMessage(context, tr('Rəyin üçün təşəkkürlər!'));
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _delete(Rating r) async {
    if (!await confirm(context, tr('Rəy silinsin?'), tr('Rəyi sil')) || !mounted) return;
    try {
      await AppScope.read(context).api.deleteRating(widget.offer.id, r.id);
      _stars = 0;
      _text.clear();
      await _load();
      if (_data != null) widget.onChanged(_data!.avg, _data!.count);
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final d = _data;
    final app = AppScope.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Text(tr('Rəylər'), style: Theme.of(context).textTheme.titleLarge),
        const Spacer(),
        if (d?.avg != null) RatingBadge(avg: d!.avg!, count: d.count),
      ]),
      const SizedBox(height: VSpace.s2),
      if (_error != null) InfoNote(_error!, error: true),
      if (d == null && _error == null) const LinearProgressIndicator(),
      if (!widget.offer.mine) ...[
        StarsRow(value: _stars, onChanged: (v) => setState(() => _stars = v), size: 28),
        TextField(
          controller: _text,
          maxLength: 500,
          maxLines: 2,
          decoration: InputDecoration(labelText: tr('Rəy mətni'), hintText: tr('Təcrübəni qısa yaz (istəyə görə)')),
        ),
        Align(
          alignment: Alignment.centerRight,
          child: FilledButton.tonal(onPressed: _busy ? null : _submit, child: Text(tr('Rəyi göndər'))),
        ),
        const SizedBox(height: VSpace.s2),
      ],
      if (d != null && d.items.isEmpty)
        Text(widget.offer.isDemo ? tr('TEST obyektində hələ rəy yoxdur. İlk rəyi sən yaz.') : tr('Hələ rəy yoxdur.'),
            style: TextStyle(color: scheme.onSurfaceVariant)),
      for (final r in d?.items ?? const <Rating>[])
        ListTile(
          contentPadding: EdgeInsets.zero,
          leading: CircleAvatar(child: Text(r.author.isEmpty ? '?' : r.author[0].toUpperCase())),
          title: Row(children: [
            Flexible(child: Text('@${r.author}', overflow: TextOverflow.ellipsis)),
            const SizedBox(width: VSpace.s2),
            StarsRow(value: r.stars, size: 14),
          ]),
          subtitle: Text([if (r.text.isNotEmpty) r.text, formatDate(r.at)].join('\n')),
          trailing: r.mine || (app.user?.moderator ?? false)
              ? IconButton(tooltip: tr('Rəyi sil'), onPressed: () => _delete(r), icon: const Icon(Icons.delete_outline_rounded))
              : null,
        ),
    ]);
  }
}

// ---------------- rezervasiya / sifariş ----------------

class _RequestSheet extends StatefulWidget {
  const _RequestSheet({required this.offer});
  final Offer offer;
  @override
  State<_RequestSheet> createState() => _RequestSheetState();
}

class _RequestSheetState extends State<_RequestSheet> {
  DateTime? _date;
  TimeOfDay? _time;
  final _qty = TextEditingController(text: '1');
  final _contact = TextEditingController();
  final _note = TextEditingController();
  String? _error;
  bool _busy = false;

  /// Real serverdə TEST obyektinə sorğu getmir; demo rejimində TEST satıcısı avtomatik cavab verir.
  bool get _blocked => widget.offer.isDemo && !kDemoMode;

  @override
  void dispose() {
    _qty.dispose();
    _contact.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final q = int.tryParse(_qty.text.trim());
    if (q == null || q < 1 || q > 100) return setState(() => _error = tr('Sayı yoxla (1–100).'));
    setState(() {
      _busy = true;
      _error = null;
    });
    String two(int n) => n.toString().padLeft(2, '0');
    try {
      await AppScope.read(context).api.sendRequest(widget.offer.id, {
        if (_date != null) 'date': '${_date!.year}-${two(_date!.month)}-${two(_date!.day)}',
        if (_time != null) 'time': '${two(_time!.hour)}:${two(_time!.minute)}',
        'quantity': q,
        'note': _note.text.trim(),
        'contact': _contact.text.trim(),
      });
      if (!mounted) return;
      Navigator.pop(context);
      showMessage(context, tr('Sorğu göndərildi. Satıcı cavab verəndə bildiriş alacaqsan.'));
    } on ApiException catch (e) {
      setState(() {
        _error = e.message;
        _busy = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final o = widget.offer;
    final meta = AppScope.of(context).meta;
    String two(int n) => n.toString().padLeft(2, '0');
    return SafeArea(
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(VSpace.s5, VSpace.s4, VSpace.s5, VSpace.s5), children: [
        Text(tr('Rezervasiya / sifariş'), style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: VSpace.s1),
        Text('${o.name} — ${meta?.serviceLabel(o) ?? o.service} · ${formatPrice(o.price, o.currency)} ${unitLabel(o.unit)}'),
        const SizedBox(height: VSpace.s3),
        if (_blocked) ...[InfoNote(tr('Bu TEST obyektidir: real satıcı yoxdur, sorğu göndərilmir.'), icon: Icons.science_outlined), const SizedBox(height: VSpace.s3)],
        if (o.isDemo && kDemoMode) ...[
          InfoNote(tr('Demo: TEST satıcısı sorğunu bir neçə saniyəyə avtomatik qəbul edəcək — bildirişə bax.'), icon: Icons.science_outlined),
          const SizedBox(height: VSpace.s3),
        ],
        Row(children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: () async {
                final now = DateTime.now();
                final d = await showDatePicker(context: context, firstDate: now, lastDate: now.add(const Duration(days: 365)), initialDate: _date ?? now);
                if (d != null) setState(() => _date = d);
              },
              icon: const Icon(Icons.event_rounded),
              label: Text(_date == null ? '${tr('Tarix')} ${tr('(istəyə görə)')}' : '${two(_date!.day)}.${two(_date!.month)}.${_date!.year}'),
            ),
          ),
          const SizedBox(width: VSpace.s2),
          Expanded(
            child: OutlinedButton.icon(
              onPressed: () async {
                final t = await showTimePicker(context: context, initialTime: _time ?? const TimeOfDay(hour: 12, minute: 0));
                if (t != null) setState(() => _time = t);
              },
              icon: const Icon(Icons.schedule_rounded),
              label: Text(_time == null ? '${tr('Saat')} ${tr('(istəyə görə)')}' : '${two(_time!.hour)}:${two(_time!.minute)}'),
            ),
          ),
        ]),
        const SizedBox(height: VSpace.s3),
        TextField(
          controller: _qty,
          keyboardType: TextInputType.number,
          decoration: InputDecoration(labelText: '${tr('Say')}${o.unit.isEmpty ? '' : ' (${unitName(o.unit)})'}'),
        ),
        const SizedBox(height: VSpace.s3),
        TextField(
          controller: _contact,
          maxLength: 100,
          decoration: InputDecoration(labelText: '${tr('Əlaqə')} ${tr('(yalnız satıcı görür)')}', hintText: tr('Telefon, WhatsApp və ya otel adı')),
        ),
        TextField(controller: _note, maxLength: 500, maxLines: 3, decoration: InputDecoration(labelText: tr('Qeyd'))),
        const SizedBox(height: VSpace.s2),
        InfoNote(tr('Ödəniş tətbiqdə alınmır: yerində satıcıya ödəyirsən.')),
        if (_error != null) ...[const SizedBox(height: VSpace.s2), InfoNote(_error!, error: true, icon: Icons.error_outline)],
        const SizedBox(height: VSpace.s4),
        FilledButton.icon(
          onPressed: _busy || _blocked ? null : _submit,
          icon: const Icon(Icons.event_available_rounded),
          label: Text(tr('Sorğu göndər')),
        ),
      ]),
    );
  }
}

// ---------------- müqayisə ----------------

class _CompareSheet extends StatelessWidget {
  const _CompareSheet({required this.data});
  final Comparison data;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final meta = AppScope.of(context).meta;
    final max = data.items.fold<double>(1, (m, o) => o.price > m ? o.price : m);
    return SafeArea(
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(VSpace.s5, VSpace.s4, VSpace.s5, VSpace.s5), children: [
        Text(tr('Qiymət müqayisəsi'), style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: VSpace.s2),
        Text(data.items.isEmpty ? data.service : (meta?.serviceLabel(data.items.first) ?? data.service),
            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
        Text(tr('Eyni xidmət, eyni vahid: {c} / {u} · ucuzdan bahaya', {'c': data.currency, 'u': unitName(data.unit)}),
            style: TextStyle(color: scheme.onSurfaceVariant)),
        const SizedBox(height: VSpace.s4),
        if (data.items.length < 2) ...[InfoNote(tr('Bu vahid üzrə ikinci təklif hələ yoxdur.')), const SizedBox(height: VSpace.s3)],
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
                  Row(children: [
                    if (o.isDemo) ...[const TestBadge(), const SizedBox(width: 6)],
                    Expanded(child: Text(o.name, style: const TextStyle(fontWeight: FontWeight.w700), overflow: TextOverflow.ellipsis)),
                  ]),
                  Text('${o.area} · ${o.hours.isEmpty ? tr('Saat göstərilməyib') : tr(o.hours)}', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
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
                  Pill(label: tr('Ən ucuz'), icon: Icons.emoji_events_outlined, background: VColors.accent, foreground: const Color(0xFF3A2200)),
              ]),
            ]),
          ),
          const SizedBox(height: VSpace.s2),
        ],
        Text(data.isDemo ? tr('Yalnız İstanbul TEST nümunələri göstərilir.') : tr('Yalnız moderatorun təsdiqlədiyi elanlar göstərilir.'),
            style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
      ]),
    );
  }
}

// ---------------- şikayət ----------------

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
    if (_category == null) return setState(() => _error = tr('Səbəbi seç.'));
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await AppScope.read(context).api.report(widget.offer.id, _category!, _detail.text.trim());
      if (!mounted) return;
      Navigator.pop(context);
      showMessage(context, tr('Şikayət göndərildi. Moderator baxacaq.'));
    } on ApiException catch (e) {
      setState(() {
        _error = e.message;
        _busy = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final cats = app.meta?.reportCategories ?? const [];
    return SafeArea(
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(VSpace.s5, VSpace.s4, VSpace.s5, VSpace.s5), children: [
        Text(tr('Elandan şikayət'), style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: VSpace.s1),
        Text('${widget.offer.name} — ${app.meta?.serviceLabel(widget.offer) ?? widget.offer.service}'),
        const SizedBox(height: VSpace.s4),
        Text(tr('Səbəb'), style: const TextStyle(fontWeight: FontWeight.w600)),
        const SizedBox(height: VSpace.s2),
        SegmentedButton<String>(
          emptySelectionAllowed: true,
          showSelectedIcon: false,
          segments: [for (final c in cats) ButtonSegment(value: c, label: Text(tr(c), textAlign: TextAlign.center))],
          selected: {?_category},
          onSelectionChanged: (s) => setState(() {
            _category = s.isEmpty ? null : s.first;
            _error = null;
          }),
        ),
        const SizedBox(height: VSpace.s4),
        TextField(
          controller: _detail,
          maxLength: 500,
          maxLines: 4,
          decoration: InputDecoration(labelText: '${tr('İzahat')} ${tr('(istəyə görə)')}', helperText: tr('Adın satıcıya göstərilmir.')),
        ),
        if (_error != null) ...[const SizedBox(height: VSpace.s2), InfoNote(_error!, error: true, icon: Icons.error_outline)],
        const SizedBox(height: VSpace.s4),
        FilledButton(onPressed: _busy ? null : _submit, child: Text(tr('Şikayəti göndər'))),
      ]),
    );
  }
}
