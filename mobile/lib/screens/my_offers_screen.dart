import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import '../widgets/offer_card.dart';
import 'offer_sheets.dart';

class MyOffersScreen extends StatefulWidget {
  const MyOffersScreen({super.key, required this.onAdd});
  final VoidCallback onAdd;
  @override
  State<MyOffersScreen> createState() => _MyOffersScreenState();
}

class _MyOffersScreenState extends State<MyOffersScreen> {
  List<Offer>? _items;
  String? _error;
  OfferState? _filter;
  int _seen = -1;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final rev = AppScope.of(context).revision;
    if (rev != _seen) {
      _seen = rev;
      _load();
    }
  }

  Future<void> _load() async {
    try {
      final items = await AppScope.read(context).api.mine();
      if (mounted) setState(() { _items = items; _error = null; });
    } on ApiException catch (e) {
      if (mounted) setState(() { _items = []; _error = e.message; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final items = _items;
    final shown = items?.where((o) => _filter == null || o.state == _filter).toList();
    int count(OfferState? s) => items?.where((o) => s == null || o.state == s).length ?? 0;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Elanlarım'))),
      body: Column(children: [
        SizedBox(
          height: 56,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: VSpace.s4, vertical: VSpace.s2),
            children: [
              for (final s in <OfferState?>[null, ...OfferState.values])
                Padding(
                  padding: const EdgeInsets.only(right: VSpace.s2),
                  child: ChoiceChip(
                    showCheckmark: false,
                    selected: _filter == s,
                    label: Text('${s == null ? tr('Hamısı') : stateLabel(s)} (${count(s)})',
                        style: TextStyle(color: _filter == s ? Theme.of(context).colorScheme.surface : null)),
                    onSelected: (_) => setState(() => _filter = s),
                  ),
                ),
            ],
          ),
        ),
        if (_error != null) Padding(padding: const EdgeInsets.all(VSpace.s4), child: InfoNote(_error!, error: true)),
        Expanded(
          child: shown == null
              ? const Center(child: CircularProgressIndicator())
              : shown.isEmpty
                  ? Center(
                      child: EmptyState(
                        icon: Icons.assignment_outlined,
                        title: tr('Burada elan yoxdur'),
                        text: tr('Xidmətini və ya məhsulunu əlavə et — yaxınlıqdakı alıcılar tapsın.'),
                        action: FilledButton.icon(onPressed: widget.onAdd, icon: const Icon(Icons.add), label: Text(tr('Elan əlavə et'))),
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        padding: const EdgeInsets.all(VSpace.s4),
                        itemCount: shown.length,
                        separatorBuilder: (_, _) => const SizedBox(height: VSpace.s3),
                        itemBuilder: (ctx, i) => OfferCard(offer: shown[i], showState: true, onTap: () => showOfferDetail(ctx, shown[i])),
                      ),
                    ),
        ),
      ]),
    );
  }
}
