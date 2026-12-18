import 'dart:async';

import 'package:geolocator/geolocator.dart';
import 'package:material_ui/material_ui.dart';

import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../config.dart';
import '../theme/tokens.dart';
import '../utils/geo.dart';
import '../widgets/common.dart';
import '../widgets/offer_card.dart';
import '../widgets/offers_map.dart';
import 'offer_sheets.dart';

enum SortMode { near, price, recent }

class ExploreScreen extends StatefulWidget {
  const ExploreScreen({super.key});
  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends State<ExploreScreen> {
  final _q = TextEditingController();
  Timer? _debounce;
  String? _category;
  String? _sub;
  double? _radiusKm;
  bool _mapView = false;
  Offer? _selected;
  String? _kind;
  double? _maxPrice;
  SortMode _sort = SortMode.recent;
  List<Offer>? _items;
  String? _error;
  bool _geoBusy = false;
  int _seenRevision = -1;
  int _requestId = 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final rev = AppScope.of(context).revision;
    if (rev != _seenRevision) {
      _seenRevision = rev;
      _load();
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _q.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final id = ++_requestId;
    final app = AppScope.read(context);
    try {
      final items = await app.api.offers(
        q: _q.text,
        category: _category,
        sub: _sub,
        kind: _kind,
        maxPrice: _maxPrice,
        sort: _sort == SortMode.price ? 'price' : 'recent',
      );
      if (mounted && id == _requestId) {
        setState(() {
          _items = items;
          _error = null;
          if (_selected != null && !items.any((o) => o.id == _selected!.id)) _selected = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted && id == _requestId) {
        setState(() {
          _items = [];
          _error = e.message;
        });
      }
    }
  }

  void _onQuery(String _) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), _load);
    setState(() {});
  }

  Future<void> _locate() async {
    final app = AppScope.read(context);
    if (app.position != null) {
      app.setPosition(null);
      setState(() {
        _sort = SortMode.recent;
        _radiusKm = null;
      });
      showMessage(context, 'Məkan unudulub.');
      return;
    }
    setState(() => _geoBusy = true);
    try {
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) perm = await Geolocator.requestPermission();
      if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) {
        throw Exception('Məkan icazəsi verilmədi.');
      }
      final p = await Geolocator.getCurrentPosition(locationSettings: const LocationSettings(timeLimit: Duration(seconds: 15)));
      app.setPosition(GeoPoint(p.latitude, p.longitude));
      setState(() => _sort = SortMode.near);
      if (mounted) showMessage(context, 'GPS aktivdir. Məkanın serverə göndərilmir.');
    } catch (e) {
      if (mounted) {
        showMessage(
          context,
          e is Exception && e.toString().contains('icazə') ? 'Məkan icazəsi verilmədi.' : 'Məkan alınmadı.',
          error: true,
        );
      }
    } finally {
      if (mounted) setState(() => _geoBusy = false);
    }
  }

  List<Offer>? get _sorted {
    final items = _items;
    final app = AppScope.of(context);
    if (items == null || app.position == null) return items;
    final within = _radiusKm == null ? items : items.where((o) => (app.distanceTo(o) ?? double.infinity) <= _radiusKm! * 1000).toList();
    if (_sort != SortMode.near) return within;
    final copy = [...within];
    copy.sort((a, b) => (app.distanceTo(a) ?? double.infinity).compareTo(app.distanceTo(b) ?? double.infinity));
    return copy;
  }

  void _setCategory(String? c) {
    setState(() {
      _category = c;
      _sub = null;
    });
    _load();
  }

  void _pickPosition(GeoPoint p) {
    AppScope.read(context).setPosition(p, manual: true);
    setState(() {
      _radiusKm ??= 2;
      _sort = SortMode.near;
    });
    showMessage(context, 'Mövqe xəritədən seçildi (yalnız bu telefonda). Radius: ${radiusLabel(_radiusKm!)}');
  }

  Future<void> _pickRadius() async {
    final app = AppScope.read(context);
    if (app.position == null) {
      showMessage(context, 'Radius üçün GPS-i aç (yuxarıda 📍) və ya xəritədə uzun basaraq mövqe seç.');
      return;
    }
    final r = await showModalBottomSheet<double>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(VSpace.s4, 0, VSpace.s4, VSpace.s2),
              child: Text('Nə qədər yaxında axtaraq?', style: Theme.of(ctx).textTheme.titleLarge),
            ),
            ListTile(
              leading: Icon(_radiusKm == null ? Icons.radio_button_checked : Icons.radio_button_off),
              title: const Text('Bütün İstanbul'),
              onTap: () => Navigator.pop(ctx, -1.0),
            ),
            for (final km in radiiKm)
              ListTile(
                leading: Icon(_radiusKm == km ? Icons.radio_button_checked : Icons.radio_button_off),
                title: Text('${radiusLabel(km)} radiusda'),
                subtitle: Text('Piyada təxminən ${walkMinutes(km * 1000)} dəqiqəyə qədər'),
                onTap: () => Navigator.pop(ctx, km),
              ),
            const SizedBox(height: VSpace.s2),
          ],
        ),
      ),
    );
    if (r == null) return;
    setState(() => _radiusKm = r < 0 ? null : r);
  }

  Future<void> _pickMaxPrice() async {
    final ctrl = TextEditingController(text: _maxPrice?.toStringAsFixed(0) ?? '');
    final result = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Maksimum qiymət'),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(suffixText: '₺', hintText: 'Limitsiz'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, ''), child: const Text('Sıfırla')),
          FilledButton(onPressed: () => Navigator.pop(ctx, ctrl.text), child: const Text('Tətbiq et')),
        ],
      ),
    );
    if (result == null) return;
    setState(() => _maxPrice = double.tryParse(result.replaceAll(',', '.')));
    _load();
  }

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final meta = app.meta;
    final items = _sorted;

    if (_mapView) return _buildMap(context, app, items);

    return RefreshIndicator(
      onRefresh: _load,
      child: CustomScrollView(
        slivers: [
          SliverAppBar(
            floating: true,
            title: const _Wordmark(),
            actions: [
              IconButton(tooltip: 'Xəritə', onPressed: () => setState(() => _mapView = true), icon: const Icon(Icons.map_outlined)),
              IconButton(
                tooltip: app.position == null ? 'Yaxınlığı göstər' : 'Məkanı unut',
                onPressed: _geoBusy ? null : _locate,
                icon: _geoBusy
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                    : Icon(
                        app.position == null ? Icons.my_location_outlined : Icons.my_location,
                        color: app.position == null ? null : scheme.primary,
                      ),
              ),
              const SizedBox(width: VSpace.s2),
            ],
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(VSpace.s4, VSpace.s2, VSpace.s4, 0),
            sliver: SliverList.list(
              children: [
                Row(
                  children: [
                    Icon(Icons.place_outlined, size: 18, color: scheme.onSurfaceVariant),
                    const SizedBox(width: 4),
                    Text(
                      meta?.city ?? 'İstanbul',
                      style: TextStyle(color: scheme.onSurfaceVariant, fontWeight: FontWeight.w600),
                    ),
                    if (app.position != null) ...[
                      const SizedBox(width: VSpace.s2),
                      Pill(
                        label: 'GPS aktiv',
                        icon: Icons.gps_fixed,
                        background: scheme.primaryContainer,
                        foreground: scheme.onPrimaryContainer,
                      ),
                    ],
                  ],
                ),
                if (kDemoMode) ...[
                  const SizedBox(height: VSpace.s2),
                  const InfoNote(
                    'Demo rejimi: server qoşulmayıb, məlumat yalnız bu telefonda saxlanılır və tətbiq bağlananda sıfırlanır. '
                    'Yeni hesab moderator kimi açılır — elan əlavə edib təsdiqləməyi sınaya bilərsən.',
                    icon: Icons.science_outlined,
                  ),
                ],
                const SizedBox(height: VSpace.s2),
                Text('Bu gün nəyə ehtiyacın var?', style: Theme.of(context).textTheme.headlineMedium),
                const SizedBox(height: VSpace.s4),
                TextField(
                  controller: _q,
                  onChanged: _onQuery,
                  textInputAction: TextInputAction.search,
                  decoration: InputDecoration(
                    hintText: 'İskender, hostel, eSIM, hamam…',
                    prefixIcon: const Icon(Icons.search_rounded),
                    suffixIcon: _q.text.isEmpty
                        ? null
                        : IconButton(
                            tooltip: 'Təmizlə',
                            icon: const Icon(Icons.close_rounded),
                            onPressed: () {
                              _q.clear();
                              _onQuery('');
                            },
                          ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(VRadius.full),
                      borderSide: BorderSide(color: scheme.outlineVariant),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(VRadius.full),
                      borderSide: BorderSide(color: scheme.outlineVariant),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(VRadius.full),
                      borderSide: BorderSide(color: scheme.primary, width: 2),
                    ),
                  ),
                ),
              ],
            ),
          ),
          SliverToBoxAdapter(
            child: SizedBox(
              height: 64,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: VSpace.s4, vertical: VSpace.s3),
                children: [
                  _chip('Hamısı', null, _category == null, () => _setCategory(null)),
                  for (final c in meta?.categories ?? const <Category>[])
                    _chip(c.name, categoryIcon(c.icon), _category == c.slug, () => _setCategory(_category == c.slug ? null : c.slug)),
                ],
              ),
            ),
          ),
          if (meta != null && meta.groups(_category).isNotEmpty) SliverToBoxAdapter(child: _subChips(meta)),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(VSpace.s4, 0, VSpace.s4, VSpace.s2),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Semantics(
                    liveRegion: true,
                    child: Text(
                      items == null
                          ? 'Yüklənir…'
                          : '${items.length} nəticə${_radiusKm != null && app.position != null ? ' · ${radiusLabel(_radiusKm!)} radiusda' : ''}',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                  const SizedBox(height: VSpace.s2),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        InkWell(
                          borderRadius: BorderRadius.circular(VRadius.full),
                          onTap: _pickRadius,
                          child: _filterButton(Icons.radar_rounded, _radiusKm == null ? 'Radius' : radiusLabel(_radiusKm!)),
                        ),
                        const SizedBox(width: VSpace.s2),
                        PopupMenuButton<String?>(
                          tooltip: 'Fəaliyyət növü',
                          initialValue: _kind,
                          onSelected: (v) {
                            setState(() => _kind = v);
                            _load();
                          },
                          itemBuilder: (_) => [
                            const PopupMenuItem(value: null, child: Text('Bütün növlər')),
                            for (final k in meta?.kinds ?? const <String>[]) PopupMenuItem(value: k, child: Text(k)),
                          ],
                          child: _filterButton(Icons.tune_rounded, _kind ?? 'Növ'),
                        ),
                        const SizedBox(width: VSpace.s2),
                        InkWell(
                          borderRadius: BorderRadius.circular(VRadius.full),
                          onTap: _pickMaxPrice,
                          child: _filterButton(
                            Icons.payments_outlined,
                            _maxPrice == null ? 'Qiymət' : '≤ ${_maxPrice!.toStringAsFixed(0)} ₺',
                          ),
                        ),
                        const SizedBox(width: VSpace.s2),
                        PopupMenuButton<SortMode>(
                          tooltip: 'Sıralama',
                          initialValue: _sort,
                          onSelected: (v) {
                            setState(() => _sort = v);
                            _load();
                          },
                          itemBuilder: (_) => [
                            PopupMenuItem(
                              value: SortMode.near,
                              enabled: app.position != null,
                              child: Text(app.position != null ? 'Ən yaxın' : 'Ən yaxın (GPS lazımdır)'),
                            ),
                            const PopupMenuItem(value: SortMode.price, child: Text('Ən ucuz')),
                            const PopupMenuItem(value: SortMode.recent, child: Text('Ən yeni')),
                          ],
                          child: _filterButton(Icons.sort_rounded, switch (_sort) {
                            SortMode.near => 'Yaxın',
                            SortMode.price => 'Ucuz',
                            SortMode.recent => 'Yeni',
                          }),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (_error != null || app.metaError != null)
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: VSpace.s4),
              sliver: SliverToBoxAdapter(child: InfoNote(_error ?? app.metaError!, error: true, icon: Icons.wifi_off_rounded)),
            ),
          if (items == null)
            SliverPadding(
              padding: const EdgeInsets.all(VSpace.s4),
              sliver: SliverList.separated(
                itemCount: 5,
                separatorBuilder: (_, _) => const SizedBox(height: VSpace.s3),
                itemBuilder: (_, _) => const OfferCardSkeleton(),
              ),
            )
          else if (items.isEmpty)
            SliverToBoxAdapter(
              child: EmptyState(
                icon: Icons.search_off_rounded,
                title: 'Heç nə tapılmadı',
                text: 'Başqa söz yoxla və ya filtrləri sıfırla. Azərbaycan hərfləri olmadan da yaza bilərsən: “shalvar”.',
                action: OutlinedButton(
                  onPressed: () {
                    _q.clear();
                    setState(() {
                      _category = null;
                      _sub = null;
                      _kind = null;
                      _maxPrice = null;
                      _radiusKm = null;
                    });
                    _load();
                  },
                  child: const Text('Filtrləri sıfırla'),
                ),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(VSpace.s4, VSpace.s2, VSpace.s4, VSpace.s8),
              sliver: SliverList.separated(
                itemCount: items.length,
                separatorBuilder: (_, _) => const SizedBox(height: VSpace.s3),
                itemBuilder: (ctx, i) => OfferCard(offer: items[i], onTap: () => showOfferDetail(ctx, items[i])),
              ),
            ),
        ],
      ),
    );
  }

  Widget _subChips(Meta meta) => SizedBox(
    height: 52,
    child: ListView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.fromLTRB(VSpace.s4, 0, VSpace.s4, VSpace.s2),
      children: [
        _chip('Hamısı', null, _sub == null, () {
          setState(() => _sub = null);
          _load();
        }, small: true),
        for (final g in meta.groups(_category))
          _chip(g.name, null, _sub == g.slug, () {
            setState(() => _sub = _sub == g.slug ? null : g.slug);
            _load();
          }, small: true),
      ],
    ),
  );

  Widget _buildMap(BuildContext context, AppState app, List<Offer>? items) {
    final meta = app.meta;
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          tooltip: 'Siyahıya qayıt',
          icon: const Icon(Icons.view_list_rounded),
          onPressed: () => setState(() => _mapView = false),
        ),
        title: Text(items == null ? 'Yüklənir…' : '${items.length} elan xəritədə'),
        actions: [
          IconButton(
            tooltip: app.position == null ? 'Mövqeyimi tap' : 'Məkanı unut',
            onPressed: _geoBusy ? null : _locate,
            icon: _geoBusy
                ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                : Icon(
                    app.position == null ? Icons.my_location_outlined : Icons.my_location,
                    color: app.position == null ? null : scheme.primary,
                  ),
          ),
          IconButton(tooltip: 'Radius', onPressed: _pickRadius, icon: const Icon(Icons.radar_rounded)),
        ],
      ),
      body: Column(
        children: [
          SizedBox(
            height: 56,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: VSpace.s3, vertical: VSpace.s2),
              children: [
                if (app.position != null)
                  _chip(
                    _radiusKm == null ? 'Radius: hamısı' : 'Radius: ${radiusLabel(_radiusKm!)}',
                    Icons.radar_rounded,
                    _radiusKm != null,
                    _pickRadius,
                  ),
                _chip('Hamısı', null, _category == null, () => _setCategory(null)),
                for (final c in meta?.categories ?? const <Category>[])
                  _chip(c.name, categoryIcon(c.icon), _category == c.slug, () => _setCategory(_category == c.slug ? null : c.slug)),
              ],
            ),
          ),
          if (meta != null && meta.groups(_category).isNotEmpty) _subChips(meta),
          if (app.position == null)
            Padding(
              padding: const EdgeInsets.fromLTRB(VSpace.s3, 0, VSpace.s3, VSpace.s2),
              child: InfoNote(
                'Mövqeyini göstərmək üçün yuxarıda 📍 düyməsinə bas və ya xəritədə istədiyin yerə uzun bas.',
                icon: Icons.touch_app_outlined,
              ),
            ),
          Expanded(
            child: items == null
                ? const Center(child: CircularProgressIndicator())
                : OffersMap(
                    items: items,
                    meta: meta,
                    position: app.position,
                    radiusKm: _radiusKm,
                    selected: _selected,
                    onSelect: (o) => setState(() => _selected = o),
                    onPickPosition: _pickPosition,
                    onOpen: (o) => showOfferDetail(context, o),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _chip(String label, IconData? icon, bool selected, VoidCallback onTap, {bool small = false}) => Padding(
    padding: const EdgeInsets.only(right: VSpace.s2),
    child: FilterChip(
      selected: selected,
      showCheckmark: false,
      avatar: icon == null
          ? null
          : Icon(icon, size: 18, color: selected ? Theme.of(context).colorScheme.surface : Theme.of(context).colorScheme.primary),
      visualDensity: small ? VisualDensity.compact : null,
      label: Text(
        label,
        style: TextStyle(
          color: selected ? Theme.of(context).colorScheme.surface : null,
          fontWeight: FontWeight.w600,
          fontSize: small ? 13 : null,
        ),
      ),
      onSelected: (_) => onTap(),
    ),
  );

  Widget _filterButton(IconData icon, String label) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      constraints: const BoxConstraints(minHeight: 40),
      padding: const EdgeInsets.symmetric(horizontal: VSpace.s3),
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(VRadius.full),
        border: Border.all(color: scheme.outlineVariant),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 16, color: scheme.onSurfaceVariant),
          const SizedBox(width: 4),
          Text(label, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        ],
      ),
    );
  }
}

class _Wordmark extends StatelessWidget {
  const _Wordmark();
  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Semantics(
      label: 'Vadolli',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(color: scheme.primary, borderRadius: BorderRadius.circular(9)),
            child: Icon(Icons.location_on_rounded, color: scheme.onPrimary, size: 22),
          ),
          const SizedBox(width: VSpace.s2),
          Text.rich(
            TextSpan(
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: -0.8),
              children: [
                const TextSpan(text: 'Vado'),
                TextSpan(
                  text: 'lli',
                  style: TextStyle(color: scheme.primary),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
