/// Backend müqaviləsi: backend/src/modules/offers/offer.view.ts
enum OfferState { pending, approved, rejected, hidden }

OfferState _state(String s) => OfferState.values.firstWhere((e) => e.name == s, orElse: () => OfferState.pending);
double? _numOrNull(Object? v) => v == null ? null : (v as num).toDouble();

class Offer {
  Offer({
    required this.id,
    required this.name,
    required this.category,
    this.sub = '',
    required this.service,
    required this.price,
    required this.currency,
    required this.unit,
    required this.area,
    required this.city,
    required this.kind,
    required this.hours,
    required this.notes,
    required this.lat,
    required this.lon,
    required this.state,
    required this.isDemo,
    required this.mine,
    required this.photoUrl,
    required this.createdAt,
    required this.updatedAt,
  });

  final String id, name, category, sub, service, currency, unit, area, city, kind, hours, notes;
  final double price;
  final double? lat, lon;
  final OfferState state;
  final bool isDemo, mine;
  final String? photoUrl;
  final DateTime createdAt, updatedAt;

  bool get hasLocation => lat != null && lon != null;

  factory Offer.fromJson(Map<String, dynamic> j) => Offer(
        id: j['id'] as String,
        name: j['name'] as String,
        category: j['category'] as String,
        sub: j['sub'] as String? ?? '',
        service: j['service'] as String,
        price: (j['price'] as num).toDouble(),
        currency: j['currency'] as String? ?? 'TRY',
        unit: j['unit'] as String? ?? '',
        area: j['area'] as String,
        city: j['city'] as String? ?? 'İstanbul',
        kind: j['kind'] as String,
        hours: j['hours'] as String? ?? '',
        notes: j['notes'] as String? ?? '',
        lat: _numOrNull(j['lat']),
        lon: _numOrNull(j['lon']),
        state: _state(j['state'] as String),
        isDemo: j['isDemo'] as bool? ?? false,
        mine: j['mine'] as bool? ?? false,
        photoUrl: j['photoUrl'] as String?,
        createdAt: DateTime.parse(j['createdAt'] as String),
        updatedAt: DateTime.parse(j['updatedAt'] as String),
      );
}

class Category {
  const Category({required this.slug, required this.name, required this.icon});
  final String slug, name, icon;
  factory Category.fromJson(Map<String, dynamic> j) =>
      Category(slug: j['slug'] as String, name: j['name'] as String, icon: j['icon'] as String);
}

class Meta {
  const Meta({
    required this.city,
    required this.currency,
    required this.categories,
    required this.kinds,
    required this.units,
    required this.reportCategories,
    required this.photoBytes,
    this.catalog = const {},
    this.catalogNote = '',
    this.googleClientId,
    this.appleEnabled = false,
  });
  final String city, currency;
  final List<Category> categories;
  final List<String> kinds, units, reportCategories;
  final int photoBytes;

  /// Kateqoriya slug → qruplar (məs. yemek → Dönər, Kabab...). Bax: catalog/build-catalog.mjs
  final Map<String, List<CatalogGroup>> catalog;
  final String catalogNote;
  final String? googleClientId;
  final bool appleEnabled;

  List<CatalogGroup> groups(String? category) => category == null ? const [] : (catalog[category] ?? const []);

  CatalogGroup? group(String category, String sub) {
    for (final g in groups(category)) {
      if (g.slug == sub) return g;
    }
    return null;
  }

  /// Elanın xidmətinə uyğun kataloq növü (ad normallaşdırılaraq, vahid eyni olmalıdır).
  CatalogItem? itemFor(String category, String sub, String service, String unit) {
    final key = normalizeKey(service);
    final gs = sub.isNotEmpty ? [?group(category, sub)] : groups(category);
    for (final g in gs) {
      for (final it in g.items) {
        if (it.unit == unit && normalizeKey(it.name) == key) return it;
      }
    }
    return null;
  }

  Category? category(String slug) {
    for (final c in categories) {
      if (c.slug == slug) return c;
    }
    return null;
  }

  factory Meta.fromJson(Map<String, dynamic> j) => Meta(
        city: j['city'] as String,
        currency: j['currency'] as String,
        categories: (j['categories'] as List).map((e) => Category.fromJson(e as Map<String, dynamic>)).toList(),
        kinds: List<String>.from(j['kinds'] as List),
        units: List<String>.from(j['units'] as List),
        reportCategories: List<String>.from(j['reportCategories'] as List),
        photoBytes: (j['limits'] as Map<String, dynamic>)['photoBytes'] as int,
        catalog: {
          for (final c in (j['catalog'] as List? ?? const []))
            (c as Map<String, dynamic>)['slug'] as String:
                (c['groups'] as List).map((g) => CatalogGroup.fromJson(g as Map<String, dynamic>)).toList(),
        },
        catalogNote: j['catalogNote'] as String? ?? '',
        googleClientId: (j['auth'] as Map<String, dynamic>?)?['googleClientId'] as String?,
        appleEnabled: (j['auth'] as Map<String, dynamic>?)?['apple'] as bool? ?? false,
      );
}

class CatalogItem {
  const CatalogItem({required this.name, required this.unit, required this.min, required this.max});
  final String name, unit;
  final double min, max;
  factory CatalogItem.fromJson(Map<String, dynamic> j) => CatalogItem(
        name: j['name'] as String,
        unit: j['unit'] as String,
        min: (j['min'] as num).toDouble(),
        max: (j['max'] as num).toDouble(),
      );

  /// -1 ucuz, 0 adi, 1 baha (±10% dözümlə).
  int verdict(double price) => price < min * 0.9 ? -1 : (price > max * 1.1 ? 1 : 0);
}

class CatalogGroup {
  const CatalogGroup({required this.slug, required this.name, required this.items});
  final String slug, name;
  final List<CatalogItem> items;
  factory CatalogGroup.fromJson(Map<String, dynamic> j) => CatalogGroup(
        slug: j['slug'] as String,
        name: j['name'] as String,
        items: (j['items'] as List).map((e) => CatalogItem.fromJson(e as Map<String, dynamic>)).toList(),
      );
}

/// backend searchWords() ilə eyni normallaşdırma (sözlər boşluqla).
String normalizeKey(String v) {
  const map = {'ə': 'e', 'ı': 'i', 'ş': 's', 'ç': 'c', 'ğ': 'g', 'ö': 'o', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u', 'i̇': 'i'};
  var s = v.replaceAll('İ', 'i').replaceAll('I', 'ı').toLowerCase();
  map.forEach((k, r) => s = s.replaceAll(k, r));
  return s
      .split(RegExp(r'[^a-z0-9]+'))
      .where((w) => w.isNotEmpty)
      .map((w) => w.replaceAllMapped(RegExp('sh|ch|kh|gh'), (m) => const {'sh': 's', 'ch': 'c', 'kh': 'x', 'gh': 'g'}[m[0]]!))
      .join(' ');
}


class AppUser {
  const AppUser({required this.id, required this.username, required this.role, required this.moderator});
  final String id, username, role;
  final bool moderator;
  factory AppUser.fromJson(Map<String, dynamic> j) => AppUser(
        id: j['id'] as String,
        username: j['username'] as String,
        role: j['role'] as String,
        moderator: j['moderator'] as bool? ?? false,
      );
}

class Comparison {
  const Comparison({required this.service, required this.unit, required this.currency, required this.isDemo, required this.items});
  final String service, unit, currency;
  final bool isDemo;
  final List<Offer> items;
  factory Comparison.fromJson(Map<String, dynamic> j) => Comparison(
        service: j['service'] as String,
        unit: j['unit'] as String,
        currency: j['currency'] as String,
        isDemo: j['isDemo'] as bool,
        items: (j['items'] as List).map((e) => Offer.fromJson(e as Map<String, dynamic>)).toList(),
      );
}

class ReportItem {
  const ReportItem({
    required this.id,
    required this.offerName,
    required this.offerService,
    required this.category,
    required this.detail,
    required this.status,
    required this.at,
  });
  final String id, offerName, offerService, category, detail, status;
  final DateTime at;
  factory ReportItem.fromJson(Map<String, dynamic> j) => ReportItem(
        id: j['id'] as String,
        offerName: j['offerName'] as String,
        offerService: j['offerService'] as String? ?? '',
        category: j['category'] as String,
        detail: j['detail'] as String? ?? '',
        status: j['status'] as String,
        at: DateTime.parse((j['resolvedAt'] ?? j['createdAt']) as String),
      );
}

class ReviewEntry {
  const ReviewEntry({required this.offerName, required this.decision, required this.reason, required this.reviewer, required this.at});
  final String offerName, decision, reason, reviewer;
  final DateTime at;
  factory ReviewEntry.fromJson(Map<String, dynamic> j) => ReviewEntry(
        offerName: j['offerName'] as String,
        decision: j['decision'] as String,
        reason: j['reason'] as String? ?? '',
        reviewer: j['reviewer'] as String,
        at: DateTime.parse(j['reviewedAt'] as String),
      );
}
