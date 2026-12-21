import 'dart:async';

import 'package:geolocator/geolocator.dart';
import 'package:material_ui/material_ui.dart';

import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../config.dart';
import '../l10n/l10n.dart';
import '../utils/voice.dart';
import '../theme/tokens.dart';
import '../utils/geo.dart';
import '../widgets/common.dart';
import '../widgets/offer_card.dart';
import '../widgets/offers_map.dart';
import 'notifications_screen.dart';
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
  bool _openNow = false;
  /// Xəritə / rayon filtri (yuvarlaqlaşdırılmış bbox) və onun adı.
  String? _bbox;
  String? _bboxLabel;
  List<String> _understood = const [];
  bool _parsing = false;
  bool _listening = false;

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
        openNow: _openNow,
        bbox: _bbox,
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
    if (_understood.isNotEmpty) _understood = const [];
    _debounce = Timer(const Duration(milliseconds: 300), _load);
    setState(() {});
  }

  /// Sərbəst mətn / səs → filtrlər (4 dildə, serverdə və ya demo rejimində telefonda təhlil olunur).
  Future<void> _smartSearch(String text) async {
    if (text.trim().isEmpty) return;
    final app = AppScope.read(context);
    setState(() => _parsing = true);
    try {
      final p = await app.api.parse(text);
      if (!mounted) return;
      _q.text = p.q;
      setState(() {
        _category = p.category;
        _sub = p.sub;
        _maxPrice = p.maxPrice;
        _openNow = p.openNow;
        if (p.sort == 'price') _sort = SortMode.price;
        if (p.area != null) {
          // Rayon: mərkəzi ətrafında ~2 km; alıcının öz mövqeyi dəyişmir.
          _bbox = areaBbox(p.area!.lat, p.area!.lon);
          _bboxLabel = p.area!.name;
        } else {
          _bbox = null;
          _bboxLabel = null;
        }
        _understood = p.chips;
      });
      if (p.near && p.area == null && app.position == null) _locate();
      if (p.relaxed) showMessage(context, tr('Dəqiq uyğunluq yoxdur — oxşar nəticələr göstərilir.'));
      await _load();
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _parsing = false);
    }
  }

  Future<void> _voice() async {
    if (_listening) {
      await Voice.stop();
      return;
    }
    setState(() => _listening = true);
    showMessage(context, tr('Dinləyirəm…'));
    await Voice.listen(
      onResult: (text) {
        _q.text = text;
        _smartSearch(text);
      },
      onError: (code) {
        if (!mounted) return;
        showMessage(
          context,
          switch (code) {
            'denied' => tr('Mikrofona icazə verilmədi.'),
            'unsupported' => tr('Bu cihaz səsli axtarışı dəstəkləmir.'),
            _ => tr('Səs tanınmadı. Yenidən cəhd et.'),
          },
          error: true,
        );
      },
      onDone: () {
        if (mounted) setState(() => _listening = false);
      },
    );
  }

  void _searchArea(List<double> b) {
    setState(() {
      _bbox = roundedBbox(b[0], b[1], b[2], b[3]);
      _bboxLabel = tr('Xəritə sahəsi');
    });
    _load();
  }

  void _reset() {
    _q.clear();
    setState(() {
      _category = null;
      _sub = null;
      _kind = null;
      _maxPrice = null;
      _radiusKm = null;
      _openNow = false;
      _bbox = null;
      _bboxLabel = null;
      _understood = const [];
    });
    _load();
  }

  Future<void> _locate() async {
    final app = AppScope.read(context);
    if (app.position != null) {
      app.setPosition(null);
      setState(() {
        _sort = SortMode.recent;
        _radiusKm = null;
      });
      showMessage(context, tr('Məkan unudulub.'));
      return;
    }
    setState(() => _geoBusy = true);
    try {
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) perm = await Geolocator.requestPermission();
      if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) {
        throw Exception('denied');
      }
      final p = await Geolocator.getCurrentPosition(locationSettings: const LocationSettings(timeLimit: Duration(seconds: 15)));
      app.setPosition(GeoPoint(p.latitude, p.longitude));
      setState(() => _sort = SortMode.near);
      if (mounted) showMessage(context, tr('GPS aktivdir. Məkanın serverə göndərilmir.'));
    } catch (e) {
      if (mounted) {
        showMessage(
          context,
          e.toString().contains('denied') ? tr('Məkan icazəsi verilmədi.') : tr('Məkan alınmadı.'),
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
    showMessage(context, '${tr('Mövqe xəritədən seçildi (yalnız bu cihazda).')} ${tr('Radius')}: ${radiusLabel(_radiusKm!)}');
  }

  Future<void> _pickRadius() async {
    final app = AppScope.read(context);
    if (app.position == null) {
      showMessage(context, tr('Radius üçün GPS-i aç və ya xəritədə mövqe seç'));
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
              child: Text(tr('Nə qədər yaxında axtaraq?'), style: Theme.of(ctx).textTheme.titleLarge),
            ),
            ListTile(
              leading: Icon(_radiusKm == null ? Icons.radio_button_checked : Icons.radio_button_off),
              title: Text(tr('Bütün İstanbul')),
              onTap: () => Navigator.pop(ctx, -1.0),
            ),
            for (final km in radiiKm)
              ListTile(
                leading: Icon(_radiusKm == km ? Icons.radio_button_checked : Icons.radio_button_off),
                title: Text(tr('{r} radiusda', {'r': radiusLabel(km)})),
                subtitle: Text(tr('Piyada təxminən {n} dəqiqəyə qədər', {'n': walkMinutes(km * 1000)})),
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
        title: Text(tr('Maksimum qiymət')),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          keyboardType: TextInputType.number,
          decoration: InputDecoration(suffixText: '₺', hintText: tr('Limitsiz')),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, ''), child: Text(tr('Sıfırla'))),
          FilledButton(onPressed: () => Navigator.pop(ctx, ctrl.text), child: Text(tr('Tətbiq et'))),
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
              IconButton(tooltip: tr('Xəritə'), onPressed: () => setState(() => _mapView = true), icon: const Icon(Icons.map_outlined)),
              IconButton(
                tooltip: app.position == null ? tr('Yaxınlığı göstər') : tr('Məkanı unut'),
                onPressed: _geoBusy ? null : _locate,
                icon: _geoBusy
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                    : Icon(
                        app.position == null ? Icons.my_location_outlined : Icons.my_location,
                        color: app.position == null ? null : scheme.primary,
                      ),
              ),
              if (app.user != null)
                IconButton(
                  tooltip: app.unread > 0 ? tr('Bildirişlər ({n} oxunmamış)', {'n': app.unread}) : tr('Bildirişlər'),
                  onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen())),
                  icon: Badge(isLabelVisible: app.unread > 0, label: Text('${app.unread}'), child: const Icon(Icons.notifications_none_rounded)),
                ),
              IconButton(
                tooltip: tr('Dil: {l}', {'l': app.lang.toUpperCase()}),
                onPressed: () => showLanguageSheet(context),
                icon: const Icon(Icons.translate_rounded),
              ),
              const SizedBox(width: VSpace.s1),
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
                        label: tr('GPS aktiv'),
                        icon: Icons.gps_fixed,
                        background: scheme.primaryContainer,
                        foreground: scheme.onPrimaryContainer,
                      ),
                    ],
                  ],
                ),
                if (kDemoMode) ...[
                  const SizedBox(height: VSpace.s2),
                  InfoNote(
                    tr('Demo rejimi: server qoşulmayıb, məlumat yalnız bu cihazda saxlanılır və tətbiq bağlananda sıfırlanır. Yeni hesab admin kimi açılır — elan, moderasiya, sorğu və admin panelini sınaya bilərsən.'),
                    icon: Icons.science_outlined,
                  ),
                ],
                const SizedBox(height: VSpace.s2),
                Text(tr('Bu gün nəyə ehtiyacın var?'), style: Theme.of(context).textTheme.headlineMedium),
                const SizedBox(height: VSpace.s4),
                TextField(
                  controller: _q,
                  onChanged: _onQuery,
                  onSubmitted: _smartSearch,
                  textInputAction: TextInputAction.search,
                  decoration: InputDecoration(
                    hintText: tr('“Taksimdə ucuz hostel”, “300 liradan ucuz dönər”…'),
                    prefixIcon: const Icon(Icons.search_rounded),
                    suffixIcon: Row(mainAxisSize: MainAxisSize.min, children: [
                      if (_q.text.isNotEmpty)
                        IconButton(
                          tooltip: tr('Axtarışı təmizlə'),
                          icon: const Icon(Icons.close_rounded),
                          onPressed: () {
                            _q.clear();
                            _onQuery('');
                          },
                        ),
                      if (_q.text.isNotEmpty)
                        IconButton(
                          tooltip: tr('Ağıllı axtarış'),
                          onPressed: _parsing ? null : () => _smartSearch(_q.text),
                          icon: _parsing
                              ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                              : Icon(Icons.auto_awesome_rounded, color: scheme.primary),
                        ),
                      IconButton(
                        tooltip: tr('Səslə axtar'),
                        onPressed: _voice,
                        icon: Icon(_listening ? Icons.mic_rounded : Icons.mic_none_rounded,
                            color: _listening ? scheme.error : scheme.primary),
                      ),
                      const SizedBox(width: 4),
                    ]),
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
                if (_understood.isNotEmpty) ...[
                  const SizedBox(height: VSpace.s2),
                  Wrap(spacing: VSpace.s2, runSpacing: VSpace.s1, crossAxisAlignment: WrapCrossAlignment.center, children: [
                    Text(tr('Başa düşdüm:'), style: TextStyle(color: scheme.onSurfaceVariant, fontWeight: FontWeight.w600)),
                    for (final c in _understood)
                      Pill(label: c, background: scheme.primaryContainer, foreground: scheme.onPrimaryContainer, icon: Icons.auto_awesome_rounded),
                  ]),
                ],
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
                  _chip(tr('Hamısı'), null, _category == null, () => _setCategory(null)),
                  for (final c in meta?.categories ?? const <Category>[])
                    _chip(c.label, categoryIcon(c.icon), _category == c.slug, () => _setCategory(_category == c.slug ? null : c.slug)),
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
                          ? tr('Yüklənir…')
                          : '${tr('{n} nəticə', {'n': items.length})}${_radiusKm != null && app.position != null ? ' · ${tr('{r} radiusda', {'r': radiusLabel(_radiusKm!)})}' : ''}',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                  if (_bbox != null) ...[
                    const SizedBox(height: VSpace.s2),
                    InputChip(
                      avatar: const Icon(Icons.travel_explore_rounded, size: 18),
                      label: Text(_bboxLabel ?? tr('Xəritə sahəsi')),
                      deleteButtonTooltipMessage: tr('Ərazi filtrini sil'),
                      onDeleted: () {
                        setState(() {
                          _bbox = null;
                          _bboxLabel = null;
                        });
                        _load();
                      },
                    ),
                  ],
                  const SizedBox(height: VSpace.s2),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        FilterChip(
                          selected: _openNow,
                          showCheckmark: false,
                          avatar: Icon(Icons.schedule_rounded, size: 16, color: _openNow ? scheme.surface : scheme.onSurfaceVariant),
                          label: Text(tr('İndi açıq'), style: TextStyle(color: _openNow ? scheme.surface : null, fontWeight: FontWeight.w600, fontSize: 13)),
                          onSelected: (v) {
                            setState(() => _openNow = v);
                            _load();
                          },
                        ),
                        const SizedBox(width: VSpace.s2),
                        InkWell(
                          borderRadius: BorderRadius.circular(VRadius.full),
                          onTap: _pickRadius,
                          child: _filterButton(Icons.radar_rounded, _radiusKm == null ? tr('Radius') : radiusLabel(_radiusKm!)),
                        ),
                        const SizedBox(width: VSpace.s2),
                        PopupMenuButton<String?>(
                          tooltip: tr('Fəaliyyət növü'),
                          initialValue: _kind,
                          onSelected: (v) {
                            setState(() => _kind = v);
                            _load();
                          },
                          itemBuilder: (_) => [
                            PopupMenuItem(value: null, child: Text(tr('Bütün növlər'))),
                            for (final k in meta?.kinds ?? const <String>[]) PopupMenuItem(value: k, child: Text(tr(k))),
                          ],
                          child: _filterButton(Icons.tune_rounded, _kind == null ? tr('Növ') : tr(_kind!)),
                        ),
                        const SizedBox(width: VSpace.s2),
                        InkWell(
                          borderRadius: BorderRadius.circular(VRadius.full),
                          onTap: _pickMaxPrice,
                          child: _filterButton(
                            Icons.payments_outlined,
                            _maxPrice == null ? tr('Qiymət') : '≤ ${_maxPrice!.toStringAsFixed(0)} ₺',
                          ),
                        ),
                        const SizedBox(width: VSpace.s2),
                        PopupMenuButton<SortMode>(
                          tooltip: tr('Sıralama'),
                          initialValue: _sort,
                          onSelected: (v) {
                            setState(() => _sort = v);
                            _load();
                          },
                          itemBuilder: (_) => [
                            PopupMenuItem(
                              value: SortMode.near,
                              enabled: app.position != null,
                              child: Text(app.position != null ? tr('Ən yaxın') : '${tr('Ən yaxın')} ${tr('(GPS lazımdır)')}'),
                            ),
                            PopupMenuItem(value: SortMode.price, child: Text(tr('Ən ucuz'))),
                            PopupMenuItem(value: SortMode.recent, child: Text(tr('Ən yeni'))),
                          ],
                          child: _filterButton(Icons.sort_rounded, switch (_sort) {
                            SortMode.near => tr('Ən yaxın'),
                            SortMode.price => tr('Ən ucuz'),
                            SortMode.recent => tr('Ən yeni'),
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
                title: tr('Heç nə tapılmadı'),
                text: tr('Başqa söz yoxla və ya filtrləri sıfırla. Azərbaycan hərfləri olmadan da yaza bilərsən: “shalvar”.'),
                action: OutlinedButton(onPressed: _reset, child: Text(tr('Filtrləri sıfırla'))),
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
        _chip(tr('Hamısı'), null, _sub == null, () {
          setState(() => _sub = null);
          _load();
        }, small: true),
        for (final g in meta.groups(_category))
          _chip(g.label, null, _sub == g.slug, () {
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
          tooltip: tr('Siyahı'),
          icon: const Icon(Icons.view_list_rounded),
          onPressed: () => setState(() => _mapView = false),
        ),
        title: Text(items == null ? tr('Yüklənir…') : tr('{n} elan xəritədə', {'n': items.length})),
        actions: [
          IconButton(
            tooltip: app.position == null ? tr('Yaxınlığı göstər') : tr('Məkanı unut'),
            onPressed: _geoBusy ? null : _locate,
            icon: _geoBusy
                ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                : Icon(
                    app.position == null ? Icons.my_location_outlined : Icons.my_location,
                    color: app.position == null ? null : scheme.primary,
                  ),
          ),
          IconButton(tooltip: tr('Radius'), onPressed: _pickRadius, icon: const Icon(Icons.radar_rounded)),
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
                    _radiusKm == null ? tr('Radius: hamısı') : '${tr('Radius')}: ${radiusLabel(_radiusKm!)}',
                    Icons.radar_rounded,
                    _radiusKm != null,
                    _pickRadius,
                  ),
                _chip(tr('Hamısı'), null, _category == null, () => _setCategory(null)),
                for (final c in meta?.categories ?? const <Category>[])
                  _chip(c.label, categoryIcon(c.icon), _category == c.slug, () => _setCategory(_category == c.slug ? null : c.slug)),
              ],
            ),
          ),
          if (meta != null && meta.groups(_category).isNotEmpty) _subChips(meta),
          if (app.position == null)
            Padding(
              padding: const EdgeInsets.fromLTRB(VSpace.s3, 0, VSpace.s3, VSpace.s2),
              child: InfoNote(
                tr('Mövqeyini göstərmək üçün yuxarıda 📍 düyməsinə bas və ya xəritədə istədiyin yerə uzun bas.'),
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
                    onSearchArea: _searchArea,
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
