import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';
import '../widgets/offer_card.dart';
import 'offer_sheets.dart';

/// Satıcı profili: həmin hesabın yayımdakı bütün elanları.
class SellerScreen extends StatefulWidget {
  const SellerScreen({super.key, required this.username});
  final String username;
  @override
  State<SellerScreen> createState() => _SellerScreenState();
}

class _SellerScreenState extends State<SellerScreen> {
  List<Offer>? _items;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    try {
      final items = await AppScope.read(context).api.offers(seller: widget.username);
      if (!mounted) return;
      setState(() {
        _items = items;
        _error = null;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _items = const [];
        _error = e.message;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final items = _items;
    final rated = items?.where((o) => o.ratingAvg != null).toList() ?? const [];
    final n = rated.fold<int>(0, (a, o) => a + o.ratingCount);
    final avg = n == 0 ? null : rated.fold<double>(0, (a, o) => a + o.ratingAvg! * o.ratingCount) / n;
    return Scaffold(
      appBar: AppBar(title: Text('@${widget.username}')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(padding: const EdgeInsets.all(VSpace.s4), children: [
          Row(children: [
            CircleAvatar(radius: 28, child: Text(widget.username[0].toUpperCase(), style: const TextStyle(fontSize: 22))),
            const SizedBox(width: VSpace.s3),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('@${widget.username}', style: Theme.of(context).textTheme.titleLarge),
                Text(tr('Satıcı'), style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
              ]),
            ),
            if (avg != null) RatingBadge(avg: avg, count: n),
          ]),
          const SizedBox(height: VSpace.s4),
          if (_error != null) InfoNote(_error!, error: true),
          if (items == null) const Center(child: CircularProgressIndicator()),
          if (items != null) Text(tr('{n} nəticə', {'n': items.length}), style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: VSpace.s2),
          if (items != null && items.isEmpty) EmptyState(icon: Icons.storefront_outlined, title: tr('Heç nə tapılmadı')),
          for (final o in items ?? const <Offer>[]) ...[
            OfferCard(offer: o, onTap: () => showOfferDetail(context, o)),
            const SizedBox(height: VSpace.s3),
          ],
        ]),
      ),
    );
  }
}
