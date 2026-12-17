import 'package:material_ui/material_ui.dart';
import 'data/app_state.dart';
import 'screens/auth_sheet.dart';
import 'screens/explore_screen.dart';
import 'screens/favorites_screen.dart';
import 'screens/moderation_screen.dart';
import 'screens/my_offers_screen.dart';
import 'screens/offer_form_screen.dart';
import 'theme/app_theme.dart';
import 'theme/tokens.dart';
import 'widgets/common.dart';

class VadolliApp extends StatelessWidget {
  const VadolliApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => AppScope(
        state: state,
        child: MaterialApp(
          title: 'Vadolli',
          debugShowCheckedModeBanner: false,
          theme: buildTheme(Brightness.light),
          darkTheme: buildTheme(Brightness.dark),
          home: const HomeShell(),
        ),
      );
}

/// Alt naviqasiya: Kəşf et · Seçilmişlər · [+] · Elanlarım · Hesab — veb versiyanın mobil düzülüşü ilə eyni.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;

  Future<void> _add() async {
    if (!await requireAuth(context, 'Elan əlavə etmək üçün daxil ol və ya hesab yarat.') || !mounted) return;
    final created = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => const OfferFormScreen()));
    if (created == true && mounted) {
      setState(() => _index = 2);
      showMessage(context, 'Elan göndərildi. Moderator təsdiqindən sonra hamıya görünəcək.');
    }
  }

  Future<void> _select(int i) async {
    if (i == 2) return _add();
    if (i == 3 && !await requireAuth(context, 'Elanlarını görmək üçün daxil ol.')) return;
    if (i == 4) return _account();
    setState(() => _index = i == 3 ? 2 : i);
  }

  Future<void> _account() async {
    final app = AppScope.read(context);
    if (app.user == null) return showAuthSheet(context);
    await showModalBottomSheet(
      context: context,
      builder: (ctx) {
        final user = app.user!;
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(VSpace.s5, 0, VSpace.s5, VSpace.s5),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(child: Text(user.username[0].toUpperCase())),
                title: Text(user.username, style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text(user.moderator ? 'Moderator' : 'İstifadəçi'),
              ),
              const SizedBox(height: VSpace.s2),
              if (user.moderator)
                OutlinedButton.icon(
                  onPressed: () {
                    Navigator.pop(ctx);
                    Navigator.push(context, MaterialPageRoute(builder: (_) => const ModerationScreen()));
                  },
                  icon: const Icon(Icons.shield_outlined),
                  label: const Text('Moderasiya paneli'),
                ),
              const SizedBox(height: VSpace.s2),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(foregroundColor: Theme.of(ctx).colorScheme.error),
                onPressed: () async {
                  Navigator.pop(ctx);
                  await app.signOut();
                  if (mounted) {
                    setState(() => _index = 0);
                    showMessage(context, 'Hesabdan çıxdın.');
                  }
                },
                icon: const Icon(Icons.logout),
                label: const Text('Çıxış'),
              ),
            ]),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    if (_index == 2 && app.user == null) _index = 0;
    final pages = [
      const ExploreScreen(),
      FavoritesScreen(onExplore: () => setState(() => _index = 0)),
      if (app.user != null) MyOffersScreen(onAdd: _add) else const SizedBox(),
    ];
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      body: SafeArea(bottom: false, child: IndexedStack(index: _index, children: pages)),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index == 2 ? 3 : _index,
        onDestinationSelected: _select,
        destinations: [
          const NavigationDestination(icon: Icon(Icons.explore_outlined), selectedIcon: Icon(Icons.explore), label: 'Kəşf et'),
          const NavigationDestination(icon: Icon(Icons.favorite_border_rounded), selectedIcon: Icon(Icons.favorite_rounded), label: 'Seçilmişlər'),
          NavigationDestination(
            icon: Container(
              width: 56, height: 32,
              decoration: BoxDecoration(color: scheme.primary, borderRadius: BorderRadius.circular(VRadius.full)),
              child: Icon(Icons.add, color: scheme.onPrimary),
            ),
            label: 'Əlavə et',
          ),
          const NavigationDestination(icon: Icon(Icons.view_list_outlined), selectedIcon: Icon(Icons.view_list), label: 'Elanlarım'),
          NavigationDestination(
            icon: const Icon(Icons.person_outline_rounded),
            label: app.user == null ? 'Daxil ol' : 'Hesab',
          ),
        ],
      ),
    );
  }
}
