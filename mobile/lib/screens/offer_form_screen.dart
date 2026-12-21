import 'dart:convert';
import 'package:geolocator/geolocator.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../theme/tokens.dart';
import '../utils/format.dart';
import '../widgets/common.dart';

class OfferFormScreen extends StatefulWidget {
  const OfferFormScreen({super.key, this.edit});
  /// Redaktə rejimi: mövcud elan (dəyişiklikdən sonra yenidən moderasiyaya düşür).
  final Offer? edit;
  @override
  State<OfferFormScreen> createState() => _OfferFormScreenState();
}

class _OfferFormScreenState extends State<OfferFormScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _service = TextEditingController();
  final _price = TextEditingController();
  final _area = TextEditingController();
  final _hours = TextEditingController();
  final _notes = TextEditingController();
  final _lat = TextEditingController();
  final _lon = TextEditingController();
  final _phone = TextEditingController();
  final _whatsapp = TextEditingController();
  final _website = TextEditingController();
  String? _category;
  String? _sub;
  String _unit = '';
  String _kind = 'Sabit';
  String? _photo; // data URL
  String? _photoError;
  String? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    // Qiymət aralığı ipucu xidmət adı və qiymət dəyişdikcə yenilənsin.
    _service.addListener(_refresh);
    _price.addListener(_refresh);
    final e = widget.edit;
    if (e != null) {
      _name.text = e.name;
      _service.text = e.service;
      _price.text = e.price == e.price.roundToDouble() ? e.price.toStringAsFixed(0) : e.price.toString();
      _area.text = e.area;
      _hours.text = e.hours;
      _notes.text = e.notes;
      _lat.text = e.lat?.toString() ?? '';
      _lon.text = e.lon?.toString() ?? '';
      _phone.text = e.phone;
      _whatsapp.text = e.whatsapp;
      _website.text = e.website;
      _category = e.category;
      _sub = e.sub.isEmpty ? null : e.sub;
      _unit = e.unit;
      _kind = e.kind;
    }
  }

  bool get _editing => widget.edit != null;

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    for (final c in [_name, _service, _price, _area, _hours, _notes, _lat, _lon, _phone, _whatsapp, _website]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _pickPhoto(ImageSource source) async {
    final max = AppScope.read(context).meta?.photoBytes ?? 1048576;
    final file = await ImagePicker().pickImage(source: source, maxWidth: 1600, imageQuality: 82);
    if (file == null) return;
    final bytes = await file.readAsBytes();
    final mime = file.mimeType ?? (file.name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
    if (bytes.length > max || !const ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].contains(mime)) {
      setState(() => _photoError = tr('1 MB-dan böyük olmayan PNG, JPEG, GIF və ya WebP şəkli seç.'));
      return;
    }
    setState(() { _photo = 'data:$mime;base64,${base64Encode(bytes)}'; _photoError = null; });
  }

  Future<void> _useGps() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(tr('Bu ictimai satış nöqtəsinin koordinatları elanda hamıya görünəcək. Ev ünvanını paylaşma. Davam edilsin?')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(tr('Ləğv et'))),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: Text(tr('Davam et'))),
        ],
      ),
    );
    if (ok != true) return;
    try {
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) perm = await Geolocator.requestPermission();
      final p = await Geolocator.getCurrentPosition();
      setState(() { _lat.text = p.latitude.toStringAsFixed(6); _lon.text = p.longitude.toStringAsFixed(6); });
    } catch (_) {
      if (mounted) showMessage(context, tr('Məkan alınmadı.'), error: true);
    }
  }

  Future<void> _submit() async {
    final valid = _form.currentState!.validate();
    setState(() {
      _photoError = _photo == null && !_editing ? tr('Şəkil məcburidir.') : null;
      _error = _category == null ? tr('Kateqoriyanı seç.') : null;
    });
    if (!valid || _photoError != null || _category == null) return;
    setState(() => _busy = true);
    final app = AppScope.read(context);
    try {
      final body = <String, Object?>{
        'name': _name.text.trim(),
        'category': _category,
        'sub': _sub ?? '',
        'service': _service.text.trim(),
        'price': double.parse(_price.text.replaceAll(',', '.')),
        'unit': _unit,
        'area': _area.text.trim(),
        'kind': _kind,
        'hours': _hours.text.trim(),
        'notes': _notes.text.trim(),
        'lat': _lat.text.isEmpty ? null : double.tryParse(_lat.text),
        'lon': _lon.text.isEmpty ? null : double.tryParse(_lon.text),
        'phone': _phone.text.trim(),
        'whatsapp': _whatsapp.text.trim(),
        'website': _website.text.trim(),
        if (_photo != null) 'photo': _photo,
      };
      _editing ? await app.api.updateOffer(widget.edit!.id, body) : await app.api.createOffer(body);
      app.bump();
      if (!mounted) return;
      Navigator.pop(context, true);
    } on ApiException catch (e) {
      setState(() { _error = e.message; _busy = false; });
    }
  }

  String? _required(String? v, String msg) => (v ?? '').trim().isEmpty ? msg : null;

  @override
  Widget build(BuildContext context) {
    final meta = AppScope.of(context).meta;
    final scheme = Theme.of(context).colorScheme;
    final section = Theme.of(context).textTheme.labelLarge?.copyWith(color: scheme.onSurfaceVariant, letterSpacing: 0.8);
    const gap = SizedBox(height: VSpace.s3);

    return Scaffold(
      appBar: AppBar(title: Text(_editing ? tr('Elanı redaktə et') : tr('Yeni elan'))),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(VSpace.s4),
          child: FilledButton(onPressed: _busy || meta == null ? null : _submit, child: Text(_busy ? tr('Göndərilir…') : tr('Yoxlamaya göndər'))),
        ),
      ),
      body: meta == null
          ? const Center(child: CircularProgressIndicator())
          : Form(
              key: _form,
              child: ListView(padding: const EdgeInsets.all(VSpace.s4), children: [
                InfoNote(
                    _editing
                        ? tr('Dəyişiklikdən sonra elan yenidən moderator yoxlamasına düşür.')
                        : tr('Elan moderator təsdiqindən sonra hamıya görünəcək. Məlumatın düzgünlüyünə sən cavabdehsən.'),
                    icon: Icons.shield_outlined),
                const SizedBox(height: VSpace.s6),
                Text(upper(tr('Şəkil')), style: section),
                gap,
                InkWell(
                  borderRadius: BorderRadius.circular(VRadius.lg),
                  onTap: () => _pickPhoto(ImageSource.gallery),
                  child: Container(
                    height: 180,
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(VRadius.lg),
                      border: Border.all(color: _photoError != null ? scheme.error : scheme.outlineVariant, width: 2),
                    ),
                    child: _photo != null
                        ? Image.memory(base64Decode(_photo!.split(',').last), fit: BoxFit.cover, width: double.infinity)
                        : _editing && widget.edit!.photoUrl != null
                        ? PhotoOrIcon(url: AppScope.of(context).api.assetUrl(widget.edit!.photoUrl), icon: null)
                        : Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                            Icon(Icons.add_photo_alternate_outlined, size: 36, color: scheme.primary),
                            const SizedBox(height: VSpace.s2),
                            Text(tr('Şəkil seç'), style: const TextStyle(fontWeight: FontWeight.w700)),
                            Text(tr('PNG, JPEG, GIF, WebP · maks. 1 MB'), style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
                          ]),
                  ),
                ),
                const SizedBox(height: VSpace.s2),
                Row(children: [
                  TextButton.icon(onPressed: () => _pickPhoto(ImageSource.camera), icon: const Icon(Icons.photo_camera_outlined), label: Text(tr('Kamera'))),
                  if (_photo != null || _editing) TextButton.icon(onPressed: () => _pickPhoto(ImageSource.gallery), icon: const Icon(Icons.swap_horiz), label: Text(tr('Şəkli dəyiş'))),
                ]),
                if (_photoError != null) Text(_photoError!, style: TextStyle(color: scheme.error, fontSize: 12)),
                const SizedBox(height: VSpace.s6),
                Text(upper(tr('Nə təklif edirsən?')), style: section),
                gap,
                Wrap(spacing: VSpace.s2, runSpacing: VSpace.s2, children: [
                  for (final c in meta.categories)
                    ChoiceChip(
                      selected: _category == c.slug,
                      showCheckmark: false,
                      avatar: Icon(categoryIcon(c.icon), size: 18, color: _category == c.slug ? scheme.surface : scheme.primary),
                      label: Text(c.label, style: TextStyle(color: _category == c.slug ? scheme.surface : null)),
                      onSelected: (_) => setState(() { _category = c.slug; _sub = null; _error = null; }),
                    ),
                ]),
                if (meta.groups(_category).isNotEmpty) ...[
                  gap,
                  Text('${tr('Qrup')} ${tr('(istəyə görə)')}', style: Theme.of(context).textTheme.labelLarge),
                  const SizedBox(height: VSpace.s2),
                  Wrap(spacing: VSpace.s2, runSpacing: VSpace.s2, children: [
                    for (final g in meta.groups(_category))
                      ChoiceChip(
                        selected: _sub == g.slug,
                        label: Text(g.label),
                        onSelected: (_) => setState(() => _sub = _sub == g.slug ? null : g.slug),
                      ),
                  ]),
                ],
                if (_category != null && _sub != null && meta.group(_category!, _sub!) != null) ...[
                  gap,
                  Text(tr('Nümunələrdən seç'), style: Theme.of(context).textTheme.labelLarge),
                  const SizedBox(height: VSpace.s2),
                  Wrap(spacing: VSpace.s2, runSpacing: VSpace.s2, children: [
                    for (final it in meta.group(_category!, _sub!)!.items)
                      ActionChip(
                        label: Text('${it.label} · ${formatPrice(it.min, 'TRY')}–${formatPrice(it.max, 'TRY')}'),
                        backgroundColor: _service.text == it.name ? scheme.primaryContainer : null,
                        onPressed: () => setState(() { _service.text = it.name; _unit = it.unit; }),
                      ),
                  ]),
                  const SizedBox(height: VSpace.s1),
                  Text(tr('Seçim xidmət adını və vahidi doldurur; istəsən dəyişə bilərsən.'),
                      style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12)),
                ],
                gap,
                TextFormField(controller: _name, maxLength: 80, decoration: InputDecoration(labelText: tr('Obyekt və ya satıcı adı'), counterText: ''),
                    validator: (v) => _required(v, tr('Adı yaz.'))),
                gap,
                TextFormField(controller: _service, maxLength: 120, decoration: InputDecoration(labelText: tr('Məhsul və ya xidmət'), hintText: tr('Məs.: Toyuq dönər'), counterText: ''),
                    validator: (v) => _required(v, tr('Məhsul və ya xidməti yaz.'))),
                gap,
                Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Expanded(
                    child: TextFormField(
                      controller: _price,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      decoration: InputDecoration(labelText: tr('Qiymət'), suffixText: meta.currency == 'TRY' ? '₺' : meta.currency),
                      validator: (v) {
                        final p = double.tryParse((v ?? '').replaceAll(',', '.'));
                        if (p == null || p < 0 || p > 1000000 || (p * 100).roundToDouble() != p * 100) return tr('Qiyməti yoxla (maks. 2 onluq).');
                        return null;
                      },
                    ),
                  ),
                  const SizedBox(width: VSpace.s3),
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      key: ValueKey('unit-$_unit'),
                      initialValue: meta.units.contains(_unit) ? _unit : '',
                      decoration: InputDecoration(labelText: tr('Vahid'), helperText: tr('Qiymət müqayisəsi üçün lazımdır'), helperMaxLines: 2),
                      items: [
                        DropdownMenuItem(value: '', child: Text(tr('Göstərilməyib'))),
                        for (final u in meta.units) DropdownMenuItem(value: u, child: Text(unitName(u))),
                      ],
                      onChanged: (v) => setState(() => _unit = v ?? ''),
                    ),
                  ),
                ]),
                if (_category != null)
                  Builder(builder: (_) {
                    final item = meta.itemFor(_category!, _sub ?? '', _service.text, _unit);
                    if (item == null) return const SizedBox.shrink();
                    return Padding(
                      padding: const EdgeInsets.only(top: VSpace.s3),
                      child: PriceRangeNote(item: item, price: double.tryParse(_price.text.replaceAll(',', '.'))),
                    );
                  }),
                const SizedBox(height: VSpace.s6),
                Text(upper(tr('Harada və nə vaxt?')), style: section),
                gap,
                SegmentedButton<String>(
                  showSelectedIcon: false,
                  segments: [for (final k in meta.kinds) ButtonSegment(value: k, label: Text(kindLabel(k)))],
                  selected: {_kind},
                  onSelectionChanged: (s) => setState(() => _kind = s.first),
                ),
                gap,
                TextFormField(controller: _area, maxLength: 160, decoration: InputDecoration(labelText: tr('Ünvan və ya satış ərazisi'), hintText: tr('Məs.: Beşiktaş, Çarşı'), counterText: ''),
                    validator: (v) => _required(v, tr('Ünvan və ya ərazini yaz.'))),
                gap,
                TextFormField(controller: _hours, maxLength: 100, decoration: InputDecoration(labelText: tr('İş saatları'), hintText: '09:00–21:00', counterText: '')),
                gap,
                Row(children: [
                  Expanded(child: TextFormField(controller: _lat, keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true), decoration: InputDecoration(labelText: tr('Enlik'), errorMaxLines: 3),
                      validator: (v) => (v ?? '').isEmpty != _lon.text.isEmpty ? tr('Enlik və uzunluğun hər ikisini yaz və ya ikisini də boş burax.') : null)),
                  const SizedBox(width: VSpace.s3),
                  Expanded(child: TextFormField(controller: _lon, keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true), decoration: InputDecoration(labelText: tr('Uzunluq')))),
                ]),
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton.icon(onPressed: _useGps, icon: const Icon(Icons.my_location), label: Text('${tr('Hazırkı məkanı götür')} ${tr('(istəyə görə)')}')),
                ),
                const SizedBox(height: VSpace.s6),
                Text(upper(tr('Alıcı səninlə necə əlaqə saxlasın?')), style: section),
                const SizedBox(height: VSpace.s1),
                Text(tr('Əlaqə məlumatı elanda hamıya görünür.'), style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
                gap,
                TextFormField(
                  controller: _phone,
                  maxLength: 32,
                  keyboardType: TextInputType.phone,
                  decoration: InputDecoration(labelText: '${tr('Telefon')} ${tr('(istəyə görə)')}', hintText: '+90 5xx xxx xx xx', counterText: ''),
                  validator: (v) => (v ?? '').trim().isEmpty || RegExp(r'^\+?[0-9 ()-]{7,24}$').hasMatch(v!.trim()) ? null : tr('Telefon nömrəsini yoxla.'),
                ),
                gap,
                TextFormField(
                  controller: _whatsapp,
                  maxLength: 32,
                  keyboardType: TextInputType.phone,
                  decoration: InputDecoration(labelText: 'WhatsApp ${tr('(istəyə görə)')}', hintText: '+90 5xx xxx xx xx', counterText: ''),
                  validator: (v) => (v ?? '').trim().isEmpty || RegExp(r'^\+?[0-9 ()-]{7,24}$').hasMatch(v!.trim()) ? null : tr('WhatsApp nömrəsini yoxla.'),
                ),
                gap,
                TextFormField(
                  controller: _website,
                  maxLength: 200,
                  keyboardType: TextInputType.url,
                  decoration: InputDecoration(labelText: '${tr('Sayt')} ${tr('(istəyə görə)')}', hintText: 'https://', counterText: ''),
                  validator: (v) => (v ?? '').trim().isEmpty || v!.trim().startsWith('https://') ? null : tr('Sayt ünvanı https:// ilə başlamalıdır.'),
                ),
                gap,
                TextFormField(controller: _notes, maxLength: 500, maxLines: 4, decoration: InputDecoration(labelText: tr('Əlavə məlumat'))),
                if (_error != null) ...[gap, InfoNote(_error!, error: true, icon: Icons.error_outline)],
                const SizedBox(height: VSpace.s8),
              ]),
            ),
    );
  }
}
