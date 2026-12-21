import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';
import '../widgets/offer_card.dart';
import 'offer_sheets.dart';

class FavoritesScreen extends StatefulWidget {
  const FavoritesScreen({super.key, required this.onExplore});
  final VoidCallback onExplore;
  @override
  State<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends State<FavoritesScreen> {
  List<Offer>? _items;
  String? _loadedFor;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final key = AppScope.of(context).favorites.join(',');
    if (key != _loadedFor) {
      _loadedFor = key;
      _load();
    }
  }

  Future<void> _load() async {
    final app = AppScope.read(context);
    final ids = [...app.favorites];
    final found = <Offer>[];
    final gone = <String>[];
    await Future.wait(ids.map((id) async {
      try {
        found.add(await app.api.offer(id));
      } on ApiException catch (e) {
        if (e.status == 404) gone.add(id);
      }
    }));
    found.sort((a, b) => ids.indexOf(a.id).compareTo(ids.indexOf(b.id)));
    if (!mounted) return;
    setState(() => _items = found);
    if (gone.isNotEmpty) app.dropFavorites(gone);
  }

  @override
  Widget build(BuildContext context) {
    final items = _items;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Seçilmişlər'))),
      body: items == null
          ? const Center(child: CircularProgressIndicator())
          : items.isEmpty
              ? Center(
                  child: EmptyState(
                    icon: Icons.favorite_border_rounded,
                    title: tr('Hələ seçilmiş yoxdur'),
                    text: tr('Bəyəndiyin elanda ♡ düyməsini seç ki, sonra tez tapasan.'),
                    action: FilledButton(onPressed: widget.onExplore, child: Text(tr('Kəşf etməyə başla'))),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView.separated(
                    padding: const EdgeInsets.all(VSpace.s4),
                    itemCount: items.length,
                    separatorBuilder: (_, _) => const SizedBox(height: VSpace.s3),
                    itemBuilder: (ctx, i) => OfferCard(offer: items[i], onTap: () => showOfferDetail(ctx, items[i])),
                  ),
                ),
    );
  }
}
