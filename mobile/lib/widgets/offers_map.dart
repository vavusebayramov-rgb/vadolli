import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../utils/geo.dart';
import 'common.dart';

/// Elanlar xəritəsi (flutter_map + CARTO/OpenStreetMap plitələri).
/// Alıcının mövqeyi yalnız bu cihazda istifadə olunur: mavi nöqtə, radius dairəsi, məsafə xətti.
class OffersMap extends StatefulWidget {
  const OffersMap({
    super.key,
    required this.items,
    required this.meta,
    required this.position,
    required this.radiusKm,
    required this.selected,
    required this.onSelect,
    required this.onPickPosition,
    required this.onOpen,
    this.onSearchArea,
  });

  final List<Offer> items;
  final Meta? meta;
  final GeoPoint? position;
  final double? radiusKm;
  final Offer? selected;
  final ValueChanged<Offer?> onSelect;
  final ValueChanged<GeoPoint> onPickPosition;
  final ValueChanged<Offer> onOpen;
  /// "Bu ərazidə axtar": görünən xəritə sahəsi [cənub, qərb, şimal, şərq].
  final ValueChanged<List<double>>? onSearchArea;

  @override
  State<OffersMap> createState() => _OffersMapState();
}

class _OffersMapState extends State<OffersMap> {
  final _map = MapController();
  bool _ready = false;
  String _fittedFor = '';
  bool _moved = false;
  double _zoom = 12;

  LatLng _ll(GeoPoint p) => LatLng(p.lat, p.lon);

  @override
  void didUpdateWidget(covariant OffersMap old) {
    super.didUpdateWidget(old);
    _fit();
  }

  void _fit({bool force = false}) {
    if (!_ready) return;
    final key = '${widget.items.length}:${widget.items.isEmpty ? '' : widget.items.first.id}:${widget.position?.lat}:${widget.radiusKm}';
    if (!force && key == _fittedFor) return;
    _fittedFor = key;
    final pos = widget.position;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (pos != null && widget.radiusKm != null) {
        final d = const Distance();
        final c = _ll(pos);
        final r = widget.radiusKm! * 1000;
        _map.fitCamera(CameraFit.bounds(
          bounds: LatLngBounds(d.offset(c, r * 1.42, 225), d.offset(c, r * 1.42, 45)),
          padding: const EdgeInsets.all(24),
        ));
        return;
      }
      final pts = [for (final o in widget.items) if (o.hasLocation) LatLng(o.lat!, o.lon!)];
      if (pos != null) pts.add(_ll(pos));
      if (pts.length >= 2) {
        _map.fitCamera(CameraFit.coordinates(coordinates: pts, padding: const EdgeInsets.fromLTRB(40, 40, 40, 160), maxZoom: 15));
      } else if (pts.length == 1) {
        _map.move(pts.first, 15);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    final pos = widget.position;
    final sel = widget.selected;

    return Stack(children: [
      FlutterMap(
        mapController: _map,
        options: MapOptions(
          initialCenter: _ll(istanbulCenter),
          initialZoom: 12,
          minZoom: 9,
          maxZoom: 19,
          onMapReady: () { _ready = true; _fit(force: true); },
          onTap: (_, _) => widget.onSelect(null),
          onPositionChanged: (cam, hasGesture) {
            final z = cam.zoom.roundToDouble();
            if (z != _zoom || (hasGesture && !_moved)) {
              setState(() {
                _zoom = z;
                if (hasGesture) _moved = true;
              });
            }
          },
          onLongPress: (_, p) => widget.onPickPosition(GeoPoint(p.latitude, p.longitude)),
        ),
        children: [
          TileLayer(
            urlTemplate: 'https://{s}.basemaps.cartocdn.com/${dark ? 'dark_all' : 'rastertiles/voyager'}/{z}/{x}/{y}{r}.png',
            subdomains: const ['a', 'b', 'c', 'd'],
            retinaMode: RetinaMode.isHighDensity(context),
            userAgentPackageName: 'app.vadolli.vadolli',
            maxZoom: 19,
          ),
          if (pos != null && widget.radiusKm != null)
            CircleLayer(circles: [
              CircleMarker(
                point: _ll(pos), radius: widget.radiusKm! * 1000, useRadiusInMeter: true,
                color: scheme.primary.withValues(alpha: 0.08), borderColor: scheme.primary, borderStrokeWidth: 2,
              ),
            ]),
          if (pos != null && sel != null && sel.hasLocation)
            PolylineLayer(polylines: [
              Polyline(
                points: [_ll(pos), LatLng(sel.lat!, sel.lon!)],
                color: VColors.accent, strokeWidth: 3,
                pattern: StrokePattern.dashed(segments: const [8, 8]),
              ),
            ]),
          MarkerLayer(markers: [
            ..._clustered(sel),
            if (sel != null && sel.hasLocation) _marker(sel, true),
            if (pos != null)
              Marker(
                point: _ll(pos), width: 26, height: 26,
                child: Semantics(
                  label: tr('Sən buradasan'),
                  child: Container(decoration: BoxDecoration(
                    color: const Color(0xFF2F6FED), shape: BoxShape.circle,
                    border: Border.all(color: Colors.white, width: 3),
                    boxShadow: const [BoxShadow(color: Color(0x552F6FED), blurRadius: 10, spreadRadius: 4)],
                  )),
                ),
              ),
          ]),
        ],
      ),
      Positioned(
        left: 4, bottom: sel == null ? 4 : 156,
        child: GestureDetector(
          onTap: () => launchUrl(Uri.parse('https://www.openstreetmap.org/copyright')),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            color: scheme.surface.withValues(alpha: 0.8),
            child: Text('© OpenStreetMap · © CARTO', style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
          ),
        ),
      ),
      if (_moved && widget.onSearchArea != null && sel == null)
        Positioned(
          top: VSpace.s3, left: 0, right: 0,
          child: Center(
            child: FilledButton.tonalIcon(
              onPressed: () {
                final b = _map.camera.visibleBounds;
                setState(() => _moved = false);
                widget.onSearchArea!([b.south, b.west, b.north, b.east]);
              },
              icon: const Icon(Icons.travel_explore_rounded),
              label: Text(tr('Bu ərazidə axtar')),
            ),
          ),
        ),
      if (pos != null && sel != null && sel.hasLocation)
        Positioned(
          top: VSpace.s3, left: 0, right: 0,
          child: Center(child: _distanceBadge(context, distanceMeters(pos, GeoPoint(sel.lat!, sel.lon!)))),
        ),
      Positioned(
        right: VSpace.s3, bottom: sel == null ? VSpace.s6 : 172,
        child: FloatingActionButton.small(
          heroTag: 'fit',
          tooltip: tr('Hamısını göstər'),
          onPressed: () => _fit(force: true),
          child: const Icon(Icons.fit_screen_rounded),
        ),
      ),
      if (sel != null)
        Positioned(
          left: VSpace.s3, right: VSpace.s3, bottom: VSpace.s3,
          child: _SelectedCard(offer: sel, meta: widget.meta, position: pos, onOpen: () => widget.onOpen(sel), onClose: () => widget.onSelect(null)),
        ),
    ]);
  }

  /// Sadə şəbəkə klasterləşməsi: yaxın markerlər zuma görə bir dairədə birləşir (toxunanda yaxınlaşır).
  List<Marker> _clustered(Offer? sel) {
    final pts = [for (final o in widget.items) if (o.hasLocation && o.id != sel?.id) o];
    if (_zoom >= 16 || pts.length < 30) return [for (final o in pts) _marker(o, false)];
    final cell = 360 / (1 << _zoom.toInt()) / 4; // ~64px xana
    final cells = <String, List<Offer>>{};
    for (final o in pts) {
      cells.putIfAbsent('${(o.lat! / cell).floor()}:${(o.lon! / cell).floor()}', () => []).add(o);
    }
    final scheme = Theme.of(context).colorScheme;
    return [
      for (final g in cells.values)
        if (g.length == 1)
          _marker(g.first, false)
        else
          () {
            final c = LatLng(g.map((o) => o.lat!).reduce((a, b) => a + b) / g.length, g.map((o) => o.lon!).reduce((a, b) => a + b) / g.length);
            final size = g.length < 10 ? 40.0 : (g.length < 50 ? 48.0 : 56.0);
            return Marker(
              point: c, width: size, height: size,
              child: Semantics(
                button: true,
                label: tr('{n} elan', {'n': g.length}),
                child: GestureDetector(
                  onTap: () => _map.move(c, (_zoom + 2).clamp(9, 18)),
                  child: Container(
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: scheme.primary, shape: BoxShape.circle,
                      border: Border.all(color: scheme.surface, width: 3),
                      boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 6, offset: Offset(0, 2))],
                    ),
                    child: Text('${g.length}', style: TextStyle(color: scheme.onPrimary, fontWeight: FontWeight.w800)),
                  ),
                ),
              ),
            );
          }(),
    ];
  }

  Marker _marker(Offer o, bool selected) {
    final scheme = Theme.of(context).colorScheme;
    final icon = categoryIcon(widget.meta?.category(o.category)?.icon);
    return Marker(
      point: LatLng(o.lat!, o.lon!),
      width: selected ? 48 : 40,
      height: selected ? 48 : 40,
      alignment: Alignment.topCenter,
      child: Semantics(
        button: true,
        label: '${o.isDemo ? 'TEST, ' : ''}${o.name}, ${widget.meta?.serviceLabel(o) ?? o.service}, ${formatPrice(o.price, o.currency)}',
        child: GestureDetector(
          onTap: () => widget.onSelect(o),
          child: Container(
            decoration: BoxDecoration(
              color: selected ? scheme.primary : scheme.surface,
              shape: BoxShape.circle,
              border: Border.all(color: scheme.primary, width: 2),
              boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 6, offset: Offset(0, 2))],
            ),
            child: Icon(icon, size: selected ? 24 : 20, color: selected ? scheme.onPrimary : scheme.primary),
          ),
        ),
      ),
    );
  }

  Widget _distanceBadge(BuildContext context, int m) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: VSpace.s3, vertical: 6),
      decoration: BoxDecoration(color: scheme.inverseSurface, borderRadius: BorderRadius.circular(VRadius.full)),
      child: Text('${formatDistance(m)} · ${tr('~{n} dəq piyada', {'n': walkMinutes(m)})}',
          style: TextStyle(color: scheme.onInverseSurface, fontWeight: FontWeight.w700)),
    );
  }
}

class _SelectedCard extends StatelessWidget {
  const _SelectedCard({required this.offer, required this.meta, required this.position, required this.onOpen, required this.onClose});
  final Offer offer;
  final Meta? meta;
  final GeoPoint? position;
  final VoidCallback onOpen, onClose;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final scheme = Theme.of(context).colorScheme;
    final d = position != null && offer.hasLocation ? distanceMeters(position!, GeoPoint(offer.lat!, offer.lon!)) : null;
    return Material(
      elevation: 6,
      borderRadius: BorderRadius.circular(VRadius.lg),
      color: scheme.surface,
      child: InkWell(
        borderRadius: BorderRadius.circular(VRadius.lg),
        onTap: onOpen,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(VSpace.s4, VSpace.s3, VSpace.s2, VSpace.s3),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                Row(children: [
                  if (offer.isDemo) ...[const TestBadge(), const SizedBox(width: 6)],
                  Expanded(child: Text(offer.name, style: t.titleMedium, maxLines: 1, overflow: TextOverflow.ellipsis)),
                ]),
                Text(meta?.serviceLabel(offer) ?? offer.service, style: t.bodyMedium?.copyWith(color: scheme.onSurfaceVariant), maxLines: 1, overflow: TextOverflow.ellipsis),
                const SizedBox(height: 4),
                Wrap(spacing: VSpace.s3, crossAxisAlignment: WrapCrossAlignment.center, children: [
                  Text('${formatPrice(offer.price, offer.currency)} ${unitLabel(offer.unit)}', style: t.titleSmall?.copyWith(fontWeight: FontWeight.w800)),
                  if (d != null) Text('${formatDistance(d)} · ~${walkMinutes(d)} ${tr('dəq')}', style: TextStyle(color: scheme.primary, fontWeight: FontWeight.w700)),
                ]),
              ]),
            ),
            Column(mainAxisSize: MainAxisSize.min, children: [
              IconButton(tooltip: tr('Bağla'), onPressed: onClose, icon: const Icon(Icons.close_rounded)),
              if (offer.hasLocation)
                IconButton.filledTonal(
                  tooltip: tr('Yol göstər'),
                  onPressed: () => launchUrl(directionsUri(offer.lat!, offer.lon!), mode: LaunchMode.externalApplication),
                  icon: const Icon(Icons.directions_walk_rounded),
                ),
            ]),
          ]),
        ),
      ),
    );
  }
}
