import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import 'offer_sheets.dart';
import 'requests_screen.dart';

/// Bildiriş mətni müştəridə, seçilmiş dildə qurulur (server yalnız növ + məlumat saxlayır).
String notificationText(AppNotification n) {
  final d = n.data;
  String s(String k) => '${d[k] ?? ''}';
  return switch (n.type) {
    'offer_approved' => tr('“{name}” elanın təsdiqləndi və yayımdadır.', {'name': s('offerName')}),
    'offer_rejected' => tr('“{name}” elanın rədd edildi: {reason}', {'name': s('offerName'), 'reason': s('reason')}),
    'request_new' => tr('@{who} “{name}” üçün sorğu göndərdi.', {'who': s('customer'), 'name': s('offerName')}),
    'request_status' => tr('“{name}” sorğusu: {status} (@{who}).',
        {'name': s('offerName'), 'status': requestStatusLabel(s('status')), 'who': s('by')}),
    'rating_new' => tr('@{who} “{name}” elanına {n} ulduz verdi.', {'who': s('author'), 'name': s('offerName'), 'n': s('stars')}),
    _ => n.type,
  };
}

IconData _icon(String type) => switch (type) {
      'offer_approved' => Icons.check_circle_outline_rounded,
      'offer_rejected' => Icons.cancel_outlined,
      'rating_new' => Icons.star_outline_rounded,
      _ => Icons.event_available_rounded,
    };

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});
  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  List<AppNotification>? _items;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    final app = AppScope.read(context);
    try {
      final items = await app.api.notifications();
      if (!mounted) return;
      setState(() {
        _items = items;
        _error = null;
      });
      if (items.any((n) => !n.read)) {
        await app.api.readAll();
        app.unread = 0;
        app.bump();
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    final items = _items;
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Bildirişlər'))),
      body: _error != null
          ? Center(child: Padding(padding: const EdgeInsets.all(VSpace.s4), child: InfoNote(_error!, error: true)))
          : items == null
              ? const Center(child: CircularProgressIndicator())
              : items.isEmpty
                  ? Center(
                      child: EmptyState(
                        icon: Icons.notifications_none_rounded,
                        title: tr('Bildiriş yoxdur'),
                        text: tr('Elanın təsdiqlənəndə, sorğu və ya rəy gələndə burada görünəcək.'),
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(vertical: VSpace.s2),
                        itemCount: items.length,
                        separatorBuilder: (_, _) => const Divider(height: 1),
                        itemBuilder: (_, i) {
                          final n = items[i];
                          return ListTile(
                            tileColor: n.read ? null : scheme.primaryContainer.withValues(alpha: 0.35),
                            leading: CircleAvatar(child: Icon(_icon(n.type))),
                            title: Text(notificationText(n)),
                            subtitle: Text(formatDate(n.at)),
                            onTap: () {
                              if (n.type.startsWith('request')) {
                                Navigator.push(context, MaterialPageRoute(builder: (_) => const RequestsScreen()));
                              } else if (n.data['offerId'] != null) {
                                openOfferById(context, '${n.data['offerId']}');
                              }
                            },
                          );
                        },
                      ),
                    ),
    );
  }
}
