import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../widgets/common.dart';

/// Admin paneli: platformanın göstəriciləri, istifadəçilər və rollar.
class AdminScreen extends StatefulWidget {
  const AdminScreen({super.key});
  @override
  State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> {
  Map<String, dynamic>? _stats;
  List<AdminUser>? _users;
  String? _error;
  final _q = TextEditingController();
  Timer? _debounce;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _q.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final api = AppScope.read(context).api;
    try {
      final r = await Future.wait([api.adminStats(), api.adminUsers(_q.text.trim())]);
      if (!mounted) return;
      setState(() {
        _stats = r[0] as Map<String, dynamic>;
        _users = r[1] as List<AdminUser>;
        _error = null;
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  Future<void> _role(AdminUser u, String role) async {
    try {
      await AppScope.read(context).api.setRole(u.id, role);
      if (mounted) showMessage(context, tr('Rol yeniləndi.'));
      await _load();
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    }
  }

  String _roleLabel(String r) => switch (r) {
        'admin' => tr('Admin'),
        'moderator' => tr('Moderator'),
        _ => tr('İstifadəçi'),
      };

  @override
  Widget build(BuildContext context) {
    final s = _stats;
    final me = AppScope.of(context).user;
    final scheme = Theme.of(context).colorScheme;
    Widget stat(String label, Object? v, IconData icon) => Card(
          child: Padding(
            padding: const EdgeInsets.all(VSpace.s3),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Icon(icon, color: scheme.primary, size: 20),
              const SizedBox(height: VSpace.s1),
              Text('${v ?? '–'}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
              Text(label, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12), maxLines: 2),
            ]),
          ),
        );
    final byCat = (s?['byCategory'] as List?)?.cast<Map<String, dynamic>>() ?? const [];
    final maxN = byCat.fold<int>(1, (m, c) => (c['n'] as int) > m ? c['n'] as int : m);
    final meta = AppScope.of(context).meta;

    return Scaffold(
      appBar: AppBar(title: Text(tr('Admin paneli'))),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(padding: const EdgeInsets.all(VSpace.s4), children: [
          Text(tr('İstifadəçilər, rollar və platformanın göstəriciləri.'), style: TextStyle(color: scheme.onSurfaceVariant)),
          const SizedBox(height: VSpace.s3),
          if (_error != null) InfoNote(_error!, error: true),
          if (s == null && _error == null) const LinearProgressIndicator(),
          if (s != null) ...[
            Text(tr('Göstəricilər'), style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: VSpace.s2),
            GridView.count(
              crossAxisCount: MediaQuery.sizeOf(context).width > 600 ? 4 : 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              childAspectRatio: 1.6,
              mainAxisSpacing: VSpace.s2,
              crossAxisSpacing: VSpace.s2,
              children: [
                stat(tr('İstifadəçilər'), s['users'], Icons.people_outline_rounded),
                stat(tr('Son 7 gündə yeni'), s['usersWeek'], Icons.person_add_alt_rounded),
                stat(tr('Real elanlar'), s['offers'], Icons.storefront_outlined),
                stat(tr('TEST obyektləri'), s['testOffers'], Icons.science_outlined),
                stat(tr('Yoxlama gözləyir'), s['pending'], Icons.hourglass_top_rounded),
                stat(tr('Açıq şikayətlər'), s['openReports'], Icons.flag_outlined),
                stat(tr('Sorğular'), s['requests'], Icons.event_note_outlined),
                stat(tr('Qəbul edilmiş sorğular'), s['acceptedRequests'], Icons.event_available_rounded),
                stat(tr('Rəylər'), s['ratings'], Icons.star_outline_rounded),
              ],
            ),
            const SizedBox(height: VSpace.s4),
            Text(tr('Kateqoriyalar'), style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: VSpace.s2),
            for (final c in byCat)
              Padding(
                padding: const EdgeInsets.only(bottom: VSpace.s2),
                child: Row(children: [
                  SizedBox(
                    width: 130,
                    child: Text(meta?.category(c['slug'] as String)?.label ?? '${c['name']}', overflow: TextOverflow.ellipsis),
                  ),
                  Expanded(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(6),
                      child: LinearProgressIndicator(value: (c['n'] as int) / maxN, minHeight: 10, backgroundColor: scheme.surfaceContainerHighest),
                    ),
                  ),
                  SizedBox(width: 44, child: Text('${c['n']}', textAlign: TextAlign.right, style: const TextStyle(fontWeight: FontWeight.w700))),
                ]),
              ),
          ],
          const SizedBox(height: VSpace.s4),
          Text(tr('İstifadəçilər'), style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: VSpace.s2),
          TextField(
            controller: _q,
            decoration: InputDecoration(prefixIcon: const Icon(Icons.search_rounded), hintText: tr('Hesab adı ilə axtar')),
            onChanged: (_) {
              _debounce?.cancel();
              _debounce = Timer(const Duration(milliseconds: 300), _load);
            },
          ),
          const SizedBox(height: VSpace.s2),
          for (final u in _users ?? const <AdminUser>[])
            Card(
              child: ListTile(
                leading: CircleAvatar(child: Text(u.username[0].toUpperCase())),
                title: Text('@${u.username}'),
                subtitle: Text('${tr('Qeydiyyat')}: ${formatDate(u.createdAt)} · ${tr('Elan')}: ${u.offers}'),
                trailing: u.username == me?.username
                    ? Pill(label: _roleLabel(u.role), background: scheme.primaryContainer, foreground: scheme.onPrimaryContainer)
                    : DropdownButton<String>(
                        value: u.role,
                        underline: const SizedBox(),
                        items: [for (final r in ['user', 'moderator', 'admin']) DropdownMenuItem(value: r, child: Text(_roleLabel(r)))],
                        onChanged: (r) => r == null || r == u.role ? null : _role(u, r),
                      ),
              ),
            ),
        ]),
      ),
    );
  }
}
