import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import 'offer_sheets.dart';

/// Rezervasiya / sifariş sorğuları: göndərdiklərim və mənə gələnlər (satıcı qəbul və ya imtina edir).
class RequestsScreen extends StatefulWidget {
  const RequestsScreen({super.key});
  @override
  State<RequestsScreen> createState() => _RequestsScreenState();
}

class _RequestsScreenState extends State<RequestsScreen> {
  List<BookingRequest>? _mine, _incoming;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    final api = AppScope.read(context).api;
    try {
      final r = await Future.wait([api.myRequests(), api.incomingRequests()]);
      if (!mounted) return;
      setState(() {
        _mine = r[0];
        _incoming = r[1];
        _error = null;
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  Future<void> _set(BookingRequest r, String status) async {
    final app = AppScope.read(context);
    String note = '';
    if (status == 'cancelled') {
      if (!await confirm(context, tr('Sorğu ləğv edilsin?'), tr('Ləğv et'))) return;
    } else {
      final ctrl = TextEditingController();
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(status == 'accepted' ? tr('Qəbul et') : tr('İmtina et')),
          content: TextField(controller: ctrl, maxLength: 250, decoration: InputDecoration(labelText: '${tr('Cavab qeydi')} ${tr('(istəyə görə)')}')),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(tr('Ləğv et'))),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: Text(status == 'accepted' ? tr('Qəbul et') : tr('İmtina et'))),
          ],
        ),
      );
      note = ctrl.text.trim();
      ctrl.dispose();
      if (ok != true) return;
    }
    try {
      await app.api.setRequestStatus(r.id, status, note);
      await _load();
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final newIncoming = _incoming?.where((r) => r.status == 'new').length ?? 0;
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: Text(tr('Sorğular')),
          bottom: TabBar(tabs: [
            Tab(text: tr('Göndərdiklərim')),
            Tab(
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Text(tr('Mənə gələnlər')),
                if (newIncoming > 0) ...[const SizedBox(width: 6), Badge(label: Text('$newIncoming'))],
              ]),
            ),
          ]),
        ),
        body: _error != null
            ? Center(child: Padding(padding: const EdgeInsets.all(VSpace.s4), child: InfoNote(_error!, error: true)))
            : TabBarView(children: [
                _list(_mine, false, EmptyState(icon: Icons.event_note_outlined, title: tr('Sorğu yoxdur'),
                    text: tr('Elanda “Rezervasiya / sifariş” düyməsi ilə satıcıya sorğu göndər.'))),
                _list(_incoming, true, EmptyState(icon: Icons.inbox_outlined, title: tr('Sorğu yoxdur'),
                    text: tr('Alıcılar elanlarına sorğu göndərəndə burada görünəcək.'))),
              ]),
      ),
    );
  }

  Widget _list(List<BookingRequest>? items, bool incoming, Widget empty) {
    if (items == null) return const Center(child: CircularProgressIndicator());
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(padding: const EdgeInsets.all(VSpace.s4), children: [
        InfoNote(tr('Rezervasiya və sifariş sorğuları. Ödəniş yerində edilir.')),
        const SizedBox(height: VSpace.s3),
        if (items.isEmpty) empty,
        for (final r in items) ...[_tile(r, incoming), const SizedBox(height: VSpace.s3)],
      ]),
    );
  }

  Widget _tile(BookingRequest r, bool incoming) {
    final scheme = Theme.of(context).colorScheme;
    final (bg, fg) = switch (r.status) {
      'new' => (VColors.warningBg, VColors.warning),
      'accepted' => (VColors.successBg, VColors.success),
      'declined' => (VColors.dangerBg, VColors.danger),
      _ => (VColors.neutralBg, VColors.neutral),
    };
    final muted = TextStyle(color: scheme.onSurfaceVariant, fontSize: 13);
    return Card(
      child: InkWell(
        onTap: () => openOfferById(context, r.offerId),
        child: Padding(
          padding: const EdgeInsets.all(VSpace.s4),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Pill(label: requestStatusLabel(r.status), background: bg, foreground: fg),
              const Spacer(),
              Text(formatDate(r.createdAt), style: muted),
            ]),
            const SizedBox(height: VSpace.s2),
            Text(r.offerName, style: Theme.of(context).textTheme.titleMedium),
            Text('${r.offerService} · ${formatPrice(r.price, 'TRY')} ${unitLabel(r.unit)}', style: muted),
            const SizedBox(height: VSpace.s2),
            Wrap(spacing: VSpace.s4, runSpacing: 4, children: [
              if (r.date != null) Text('${tr('Tarix')}: ${r.date}${r.time.isEmpty ? '' : ' ${r.time}'}'),
              Text('${tr('Say')}: ${r.quantity}'),
              Text('${incoming ? tr('Müştəri') : tr('Satıcı')}: @${incoming ? r.customer : r.seller}'),
            ]),
            if (incoming && r.contact.isNotEmpty) Text('${tr('Əlaqə')}: ${r.contact}'),
            if (r.note.isNotEmpty) Text('${tr('Qeyd')}: ${r.note}', style: muted),
            if (r.sellerNote.isNotEmpty) Text('${tr('Satıcının cavabı')}: ${r.sellerNote}', style: const TextStyle(fontWeight: FontWeight.w600)),
            if (incoming && r.status == 'new') ...[
              const SizedBox(height: VSpace.s3),
              Row(children: [
                Expanded(child: FilledButton(onPressed: () => _set(r, 'accepted'), child: Text(tr('Qəbul et')))),
                const SizedBox(width: VSpace.s2),
                Expanded(
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(foregroundColor: scheme.error),
                    onPressed: () => _set(r, 'declined'),
                    child: Text(tr('İmtina et')),
                  ),
                ),
              ]),
            ],
            if (!incoming && (r.status == 'new' || r.status == 'accepted')) ...[
              const SizedBox(height: VSpace.s2),
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(onPressed: () => _set(r, 'cancelled'), child: Text(tr('Ləğv et'))),
              ),
            ],
          ]),
        ),
      ),
    );
  }
}
