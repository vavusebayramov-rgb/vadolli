import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'config.dart';
import 'data/app_state.dart';
import 'l10n/l10n.dart';
import 'screens/admin_screen.dart';
import 'screens/auth_sheet.dart';
import 'screens/explore_screen.dart';
import 'screens/favorites_screen.dart';
import 'screens/moderation_screen.dart';
import 'screens/my_offers_screen.dart';
import 'screens/notifications_screen.dart';
import 'screens/offer_form_screen.dart';
import 'screens/requests_screen.dart';
import 'screens/seller_screen.dart';
import 'theme/app_theme.dart';
import 'theme/tokens.dart';
import 'widgets/common.dart';

class VadolliApp extends StatelessWidget {
  const VadolliApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => AppScope(
        state: state,
        child: ListenableBuilder(
          listenable: state,
          // Dil dəyişəndə bütün ağac yenidən qurulur (mətnlər tr() ilə build zamanı oxunur).
          builder: (_, _) => MaterialApp(
            key: ValueKey(state.lang),
            title: 'Vadolli',
            debugShowCheckedModeBanner: false,
            theme: buildTheme(Brightness.light),
            darkTheme: buildTheme(Brightness.dark),
            home: const HomeShell(),
          ),
        ),
      );
}

/// Alt naviqasiya: Kəşf et · Seçilmişlər · [+] · Elanlarım · Hesab.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;
  Timer? _poll;

  @override
  void initState() {
    super.initState();
    // Oxunmamış bildirişlər: hər 60 saniyədən bir (yalnız hesaba daxil olanda).
    _poll = Timer.periodic(const Duration(seconds: 60), (_) => AppScope.read(context).refreshUnread());
  }

  @override
  void dispose() {
    _poll?.cancel();
    super.dispose();
  }

  Future<void> _add() async {
    if (!await requireAuth(context, tr('Elan əlavə etmək üçün daxil ol və ya hesab yarat.')) || !mounted) return;
    final created = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => const OfferFormScreen()));
    if (created == true && mounted) {
      setState(() => _index = 2);
      showMessage(context, tr('Elan göndərildi. Moderator təsdiqindən sonra hamıya görünəcək.'));
    }
  }

  Future<void> _select(int i) async {
    if (i == 2) return _add();
    if (i == 3 && !await requireAuth(context, tr('Bu bölmə üçün daxil ol.'))) return;
    setState(() => _index = switch (i) { 3 => 2, 4 => 3, _ => i });
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    if (_index == 2 && app.user == null) _index = 0;
    final pages = [
      const ExploreScreen(),
      FavoritesScreen(onExplore: () => setState(() => _index = 0)),
      if (app.user != null) MyOffersScreen(onAdd: _add) else const SizedBox(),
      AccountScreen(onSignedOut: () => setState(() => _index = 0)),
    ];
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(children: [
          const TestStrip(),
          Expanded(child: IndexedStack(index: _index, children: pages)),
        ]),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: switch (_index) { 2 => 3, 3 => 4, _ => _index },
        onDestinationSelected: _select,
        destinations: [
          NavigationDestination(icon: const Icon(Icons.explore_outlined), selectedIcon: const Icon(Icons.explore), label: tr('Kəşf et')),
          NavigationDestination(
              icon: const Icon(Icons.favorite_border_rounded), selectedIcon: const Icon(Icons.favorite_rounded), label: tr('Seçilmişlər')),
          NavigationDestination(
            icon: Container(
              width: 56, height: 32,
              decoration: BoxDecoration(color: scheme.primary, borderRadius: BorderRadius.circular(VRadius.full)),
              child: Icon(Icons.add, color: scheme.onPrimary),
            ),
            label: tr('Əlavə et'),
          ),
          NavigationDestination(icon: const Icon(Icons.view_list_outlined), selectedIcon: const Icon(Icons.view_list), label: tr('Elanlarım')),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: app.unread > 0,
              label: Text('${app.unread}'),
              child: const Icon(Icons.person_outline_rounded),
            ),
            selectedIcon: Badge(isLabelVisible: app.unread > 0, label: Text('${app.unread}'), child: const Icon(Icons.person_rounded)),
            label: app.user == null ? tr('Daxil ol') : tr('Hesab'),
          ),
        ],
      ),
    );
  }
}

/// Sınaq versiyası zolağı: TEST obyektləri real deyil.
class TestStrip extends StatelessWidget {
  const TestStrip({super.key});
  @override
  Widget build(BuildContext context) => Semantics(
        container: true,
        child: Container(
          width: double.infinity,
          color: const Color(0xFFFFE8B0),
          padding: const EdgeInsets.symmetric(horizontal: VSpace.s3, vertical: 4),
          child: Text(
            tr('SINAQ VERSİYASI · “TEST” işarəli obyektlər nümunədir, real satıcı deyil'),
            textAlign: TextAlign.center,
            style: const TextStyle(color: Color(0xFF4A3300), fontSize: 12, fontWeight: FontWeight.w700),
          ),
        ),
      );
}

/// Hesab: dil, bildirişlər, sorğular, satıcı profili, moderasiya, admin, çıxış.
class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key, required this.onSignedOut});
  final VoidCallback onSignedOut;

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final user = app.user;
    final scheme = Theme.of(context).colorScheme;
    final lang = kLangs.firstWhere((l) => l.$1 == app.lang);
    void open(Widget w) => Navigator.push(context, MaterialPageRoute(builder: (_) => w));

    return Scaffold(
      appBar: AppBar(title: Text(tr('Hesab'))),
      body: ListView(padding: const EdgeInsets.symmetric(vertical: VSpace.s2), children: [
        if (user == null)
          Padding(
            padding: const EdgeInsets.all(VSpace.s4),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Text(tr('İstanbulda turist üçün hər şeyin qiyməti bir yerdə: müqayisə et, yaxınlıqda tap.'),
                  style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: VSpace.s4),
              FilledButton.icon(onPressed: () => showAuthSheet(context), icon: const Icon(Icons.login_rounded), label: Text(tr('Daxil ol'))),
            ]),
          )
        else ...[
          ListTile(
            leading: CircleAvatar(child: Text(user.username[0].toUpperCase())),
            title: Text(user.username, style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text(user.admin ? tr('Admin') : (user.moderator ? tr('Moderator') : tr('İstifadəçi'))),
          ),
          const Divider(),
          ListTile(
            leading: Badge(isLabelVisible: app.unread > 0, label: Text('${app.unread}'), child: const Icon(Icons.notifications_none_rounded)),
            title: Text(tr('Bildirişlər')),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () => open(const NotificationsScreen()),
          ),
          ListTile(
            leading: const Icon(Icons.event_note_outlined),
            title: Text(tr('Sorğular')),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () => open(const RequestsScreen()),
          ),
          ListTile(
            leading: const Icon(Icons.storefront_outlined),
            title: Text(tr('Satıcı profilim')),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () => open(SellerScreen(username: user.username)),
          ),
          if (user.moderator)
            ListTile(
              leading: const Icon(Icons.shield_outlined),
              title: Text(tr('Moderasiya paneli')),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => open(const ModerationScreen()),
            ),
          if (user.admin)
            ListTile(
              leading: const Icon(Icons.admin_panel_settings_outlined),
              title: Text(tr('Admin paneli')),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => open(const AdminScreen()),
            ),
        ],
        const Divider(),
        ListTile(
          leading: const Icon(Icons.translate_rounded),
          title: Text(tr('Dil')),
          subtitle: Text('${lang.$3}  ${lang.$2}'),
          trailing: const Icon(Icons.chevron_right_rounded),
          onTap: () => showLanguageSheet(context),
        ),
        if (user != null)
          ListTile(
            leading: Icon(Icons.logout, color: scheme.error),
            title: Text(tr('Çıxış'), style: TextStyle(color: scheme.error)),
            onTap: () async {
              await app.signOut();
              onSignedOut();
              if (context.mounted) showMessage(context, tr('Hesabdan çıxdın.'));
            },
          ),
        const Divider(),
        Padding(
          padding: const EdgeInsets.all(VSpace.s4),
          child: Text(
            '${tr('Vadolli 1.2 · Sınaq versiyası · TEST obyektləri real deyil · Məkanın cihazında qalır')}${kDemoMode ? ' · Demo' : ''}',
            style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12),
            textAlign: TextAlign.center,
          ),
        ),
      ]),
    );
  }
}
