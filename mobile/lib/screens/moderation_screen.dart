import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../l10n/l10n.dart';
import '../data/models.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../widgets/common.dart';

class ModerationScreen extends StatefulWidget {
  const ModerationScreen({super.key});
  @override
  State<ModerationScreen> createState() => _ModerationScreenState();
}

class _ModerationScreenState extends State<ModerationScreen> {
  List<Offer>? _queue;
  List<ReportItem>? _reports;
  List<ReviewEntry>? _history;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    final api = AppScope.read(context).api;
    try {
      final r = await Future.wait([api.queue(), api.reports(), api.history()]);
      if (!mounted) return;
      setState(() {
        _queue = r[0] as List<Offer>;
        _reports = r[1] as List<ReportItem>;
        _history = r[2] as List<ReviewEntry>;
        _error = null;
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  Future<void> _resolve(ReportItem r, String decision) async {
    if (decision == 'hide') {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(tr('Elan gizlədilsin?')),
          content: Text(tr('Elan hamı üçün yayımdan çıxarılacaq.')),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(tr('Ləğv et'))),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: Text(tr('Gizlət'))),
          ],
        ),
      );
      if (ok != true) return;
    }
    if (!mounted) return;
    final app = AppScope.read(context);
    try {
      await app.api.decideReport(r.id, decision);
      app.bump();
      if (mounted) showMessage(context, decision == 'hide' ? tr('Elan gizlədildi.') : tr('Şikayət bağlandı.'));
      _load();
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final openReports = _reports?.where((r) => r.status == 'open').length ?? 0;
    Widget tab(String label, int n) => Tab(
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Text(label),
            if (n > 0) ...[const SizedBox(width: 6), Badge(label: Text('$n'))],
          ]),
        );
    return DefaultTabController(
      length: 3,
      child: Scaffold(
        appBar: AppBar(
          title: Text(tr('Moderasiya')),
          bottom: TabBar(isScrollable: true, tabAlignment: TabAlignment.start, tabs: [
            tab(tr('Növbə'), _queue?.length ?? 0),
            tab(tr('Şikayətlər'), openReports),
            Tab(text: tr('Son qərarlar')),
          ]),
        ),
        body: _error != null
            ? Center(child: Padding(padding: const EdgeInsets.all(VSpace.s4), child: InfoNote(_error!, error: true)))
            : TabBarView(children: [
                _list(_queue, (o) => _QueueItem(offer: o, onDone: () { AppScope.read(context).bump(); _load(); }),
                    EmptyState(icon: Icons.done_all_rounded, title: tr('Növbə boşdur'), text: tr('Yoxlama gözləyən elan yoxdur.'))),
                _list(_reports, (r) => _ReportTile(item: r, onResolve: _resolve),
                    EmptyState(icon: Icons.inbox_outlined, title: tr('Şikayət yoxdur'))),
                _list(_history, (h) => _HistoryTile(entry: h),
                    EmptyState(icon: Icons.history_rounded, title: tr('Hələ qərar yoxdur'))),
              ]),
      ),
    );
  }

  Widget _list<T>(List<T>? items, Widget Function(T) builder, Widget empty) {
    if (items == null) return const Center(child: CircularProgressIndicator());
    if (items.isEmpty) return Center(child: empty);
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.all(VSpace.s4),
        itemCount: items.length,
        separatorBuilder: (_, _) => const SizedBox(height: VSpace.s3),
        itemBuilder: (_, i) => builder(items[i]),
      ),
    );
  }
}

class _QueueItem extends StatefulWidget {
  const _QueueItem({required this.offer, required this.onDone});
  final Offer offer;
  final VoidCallback onDone;
  @override
  State<_QueueItem> createState() => _QueueItemState();
}

class _QueueItemState extends State<_QueueItem> {
  final _reason = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  Future<void> _decide(String decision) async {
    if (decision == 'rejected' && _reason.text.trim().isEmpty) {
      return setState(() => _error = tr('İmtina səbəbini yaz — satıcı onu görəcək.'));
    }
    setState(() { _busy = true; _error = null; });
    try {
      await AppScope.read(context).api.decide(widget.offer.id, decision, _reason.text.trim());
      if (mounted) showMessage(context, decision == 'approved' ? tr('Elan təsdiqləndi.') : tr('Elan rədd edildi.'));
      widget.onDone();
    } on ApiException catch (e) {
      setState(() { _error = e.message; _busy = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final o = widget.offer;
    final cat = app.meta?.category(o.category);
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        AspectRatio(aspectRatio: 16 / 9, child: PhotoOrIcon(url: app.api.assetUrl(o.photoUrl), icon: cat?.icon)),
        Padding(
          padding: const EdgeInsets.all(VSpace.s4),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${cat?.label ?? o.category} · ${kindLabel(o.kind)} · ${formatDate(o.createdAt)}', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12)),
            const SizedBox(height: VSpace.s1),
            Text(o.name, style: Theme.of(context).textTheme.titleMedium),
            Text('${o.service} — ${formatPrice(o.price, o.currency)} ${unitLabel(o.unit)}'),
            Text('${o.area}${o.hours.isEmpty ? '' : ' · ${o.hours}'}', style: TextStyle(color: scheme.onSurfaceVariant)),
            if (o.notes.isNotEmpty) ...[const SizedBox(height: VSpace.s2), Text(o.notes)],
            const SizedBox(height: VSpace.s3),
            TextField(
              controller: _reason,
              maxLength: 250,
              maxLines: 2,
              decoration: InputDecoration(labelText: tr('İmtina səbəbi'), helperText: tr('Təsdiq üçün lazım deyil')),
            ),
            if (_error != null) InfoNote(_error!, error: true, icon: Icons.error_outline),
            const SizedBox(height: VSpace.s2),
            Row(children: [
              Expanded(child: FilledButton.icon(onPressed: _busy ? null : () => _decide('approved'), icon: const Icon(Icons.check), label: Text(tr('Təsdiqlə')))),
              const SizedBox(width: VSpace.s2),
              Expanded(
                child: OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(foregroundColor: scheme.error),
                  onPressed: _busy ? null : () => _decide('rejected'),
                  icon: const Icon(Icons.close),
                  label: Text(tr('Rədd et')),
                ),
              ),
            ]),
          ]),
        ),
      ]),
    );
  }
}

final _reportLabels = {'open': 'Açıq', 'dismissed': 'Bağlandı', 'hidden': 'Elan gizlədildi', 'withdrawn': 'Elan silinib'};

class _ReportTile extends StatelessWidget {
  const _ReportTile({required this.item, required this.onResolve});
  final ReportItem item;
  final void Function(ReportItem, String) onResolve;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final open = item.status == 'open';
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(VSpace.s4),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Pill(
              label: _reportLabels.containsKey(item.status) ? tr(_reportLabels[item.status]!) : item.status,
              background: open ? VColors.warningBg : (item.status == 'hidden' ? VColors.dangerBg : VColors.neutralBg),
              foreground: open ? VColors.warning : (item.status == 'hidden' ? VColors.danger : VColors.neutral),
            ),
            const SizedBox(width: VSpace.s2),
            Text(formatDate(item.at), style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
          ]),
          const SizedBox(height: VSpace.s2),
          Text(item.offerName, style: Theme.of(context).textTheme.titleMedium),
          if (item.offerService.isNotEmpty) Text(item.offerService, style: TextStyle(color: scheme.onSurfaceVariant)),
          const SizedBox(height: VSpace.s1),
          Text.rich(TextSpan(children: [
            TextSpan(text: tr(item.category), style: const TextStyle(fontWeight: FontWeight.w700)),
            if (item.detail.isNotEmpty) TextSpan(text: ' — ${item.detail}'),
          ])),
          if (open) ...[
            const SizedBox(height: VSpace.s3),
            Row(children: [
              Expanded(child: OutlinedButton(onPressed: () => onResolve(item, 'dismiss'), child: Text(tr('Şikayəti bağla')))),
              const SizedBox(width: VSpace.s2),
              Expanded(
                child: OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(foregroundColor: scheme.error),
                  onPressed: () => onResolve(item, 'hide'),
                  icon: const Icon(Icons.visibility_off_outlined),
                  label: Text(tr('Gizlət')),
                ),
              ),
            ]),
          ],
        ]),
      ),
    );
  }
}

class _HistoryTile extends StatelessWidget {
  const _HistoryTile({required this.entry});
  final ReviewEntry entry;
  @override
  Widget build(BuildContext context) {
    final approved = entry.decision == 'approved';
    return Card(
      child: ListTile(
        leading: Pill(
          label: approved ? tr('Təsdiq') : tr('Rədd'),
          background: approved ? VColors.successBg : VColors.dangerBg,
          foreground: approved ? VColors.success : VColors.danger,
        ),
        title: Text(entry.offerName, style: const TextStyle(fontWeight: FontWeight.w600)),
        subtitle: Text('${entry.reviewer} · ${formatDate(entry.at)}${entry.reason.isEmpty ? '' : '\n${entry.reason}'}'),
      ),
    );
  }
}
