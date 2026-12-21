import '../l10n/l10n.dart';

/// Backend müqaviləsi: backend/src/modules/offers/offer.view.ts
enum OfferState { pending, approved, rejected, hidden }

OfferState _state(String s) => OfferState.values.firstWhere((e) => e.name == s, orElse: () => OfferState.pending);
double? _numOrNull(Object? v) => v == null ? null : (v as num).toDouble();
Map<String, String>? _i18n(Object? v) => v is Map ? v.map((k, x) => MapEntry(k as String, x as String)) : null;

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
    this.phone = '',
    this.whatsapp = '',
    this.website = '',
    this.ratingAvg,
    this.ratingCount = 0,
    this.seller,
    this.openNow,
  });

  final String id, name, category, sub, service, currency, unit, area, city, kind, hours, notes;
  final double price;
  final double? lat, lon;
  final OfferState state;
  final bool isDemo, mine;
  final String? photoUrl;
  final DateTime createdAt, updatedAt;
  /// Satıcı ilə əlaqə; TEST obyektlərində boşdur.
  final String phone, whatsapp, website;
  final double? ratingAvg;
  final int ratingCount;
  /// Satıcının ictimai hesab adı; TEST obyektlərində null.
  final String? seller;
  /// İş saatına görə indi açıqdır (İstanbul vaxtı); format tanınmırsa null.
  final bool? openNow;

  Offer withRating(double? avg, int count) => Offer(
        id: id, name: name, category: category, sub: sub, service: service, price: price, currency: currency, unit: unit,
        area: area, city: city, kind: kind, hours: hours, notes: notes, lat: lat, lon: lon, state: state, isDemo: isDemo,
        mine: mine, photoUrl: photoUrl, createdAt: createdAt, updatedAt: updatedAt, phone: phone, whatsapp: whatsapp,
        website: website, ratingAvg: avg, ratingCount: count, seller: seller, openNow: openNow,
      );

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
        phone: j['phone'] as String? ?? '',
        whatsapp: j['whatsapp'] as String? ?? '',
        website: j['website'] as String? ?? '',
        ratingAvg: _numOrNull((j['rating'] as Map<String, dynamic>?)?['avg']),
        ratingCount: (j['rating'] as Map<String, dynamic>?)?['count'] as int? ?? 0,
        seller: (j['seller'] as Map<String, dynamic>?)?['username'] as String?,
        openNow: j['openNow'] as bool?,
      );
}

class Category {
  const Category({required this.slug, required this.name, required this.icon, this.i18n});
  final String slug, name, icon;
  final Map<String, String>? i18n;
  /// Seçilmiş dildə ad.
  String get label => loc(name, i18n);
  factory Category.fromJson(Map<String, dynamic> j) =>
      Category(slug: j['slug'] as String, name: j['name'] as String, icon: j['icon'] as String, i18n: _i18n(j['i18n']));
}

class Area {
  const Area(this.name, this.lat, this.lon);
  final String name;
  final double lat, lon;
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
    this.areas = const [],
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
  final List<Area> areas;

  /// Xidmət adı seçilmiş dildə: kataloq növünə uyğundursa onun tərcüməsi, yoxsa satıcının yazdığı mətn.
  String serviceLabel(Offer o) => itemFor(o.category, o.sub, o.service, o.unit)?.label ?? o.service;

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
        areas: [
          for (final a in (j['areas'] as List? ?? const []))
            Area((a as Map<String, dynamic>)['name'] as String, (a['lat'] as num).toDouble(), (a['lon'] as num).toDouble()),
        ],
      );
}

class CatalogItem {
  const CatalogItem({required this.name, required this.unit, required this.min, required this.max, this.i18n});
  final String name, unit;
  final double min, max;
  final Map<String, String>? i18n;
  String get label => loc(name, i18n);
  factory CatalogItem.fromJson(Map<String, dynamic> j) => CatalogItem(
        i18n: _i18n(j['i18n']),
        name: j['name'] as String,
        unit: j['unit'] as String,
        min: (j['min'] as num).toDouble(),
        max: (j['max'] as num).toDouble(),
      );

  /// -1 ucuz, 0 adi, 1 baha (±10% dözümlə).
  int verdict(double price) => price < min * 0.9 ? -1 : (price > max * 1.1 ? 1 : 0);
}

class CatalogGroup {
  const CatalogGroup({required this.slug, required this.name, required this.items, this.i18n});
  final String slug, name;
  final List<CatalogItem> items;
  final Map<String, String>? i18n;
  String get label => loc(name, i18n);
  factory CatalogGroup.fromJson(Map<String, dynamic> j) => CatalogGroup(
        i18n: _i18n(j['i18n']),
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
  bool get admin => role == 'admin';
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

class Rating {
  const Rating({required this.id, required this.stars, required this.text, required this.author, required this.mine, required this.at});
  final String id, text, author;
  final int stars;
  final bool mine;
  final DateTime at;
  factory Rating.fromJson(Map<String, dynamic> j) => Rating(
        id: j['id'] as String,
        stars: j['stars'] as int,
        text: j['text'] as String? ?? '',
        author: j['author'] as String,
        mine: j['mine'] as bool? ?? false,
        at: DateTime.parse(j['updatedAt'] as String),
      );
}

class Ratings {
  const Ratings({required this.avg, required this.count, required this.items});
  final double? avg;
  final int count;
  final List<Rating> items;
  factory Ratings.fromJson(Map<String, dynamic> j) => Ratings(
        avg: _numOrNull(j['avg']),
        count: j['count'] as int,
        items: (j['items'] as List).map((e) => Rating.fromJson(e as Map<String, dynamic>)).toList(),
      );
}

/// Rezervasiya / sifariş sorğusu. status: new | accepted | declined | cancelled
class BookingRequest {
  const BookingRequest({
    required this.id, required this.offerId, required this.offerName, required this.offerService, required this.price,
    required this.unit, required this.date, required this.time, required this.quantity, required this.note, required this.contact,
    required this.status, required this.sellerNote, required this.customer, required this.seller, required this.createdAt,
  });
  final String id, offerId, offerName, offerService, unit, time, note, contact, status, sellerNote, customer, seller;
  final String? date;
  final double price;
  final int quantity;
  final DateTime createdAt;
  factory BookingRequest.fromJson(Map<String, dynamic> j) => BookingRequest(
        id: j['id'] as String,
        offerId: j['offerId'] as String,
        offerName: j['offerName'] as String,
        offerService: j['offerService'] as String? ?? '',
        price: (j['price'] as num).toDouble(),
        unit: j['unit'] as String? ?? '',
        date: j['date'] as String?,
        time: j['time'] as String? ?? '',
        quantity: j['quantity'] as int? ?? 1,
        note: j['note'] as String? ?? '',
        contact: j['contact'] as String? ?? '',
        status: j['status'] as String,
        sellerNote: j['sellerNote'] as String? ?? '',
        customer: j['customer'] as String,
        seller: j['seller'] as String,
        createdAt: DateTime.parse(j['createdAt'] as String),
      );
}

/// Bildiriş: mətni müştəri seçilmiş dildə qurur (type + data).
class AppNotification {
  const AppNotification({required this.id, required this.type, required this.data, required this.at, required this.read});
  final String id, type;
  final Map<String, dynamic> data;
  final DateTime at;
  final bool read;
  factory AppNotification.fromJson(Map<String, dynamic> j) => AppNotification(
        id: j['id'] as String,
        type: j['type'] as String,
        data: (j['data'] as Map?)?.cast<String, dynamic>() ?? const {},
        at: DateTime.parse(j['createdAt'] as String),
        read: j['readAt'] != null,
      );
}

class AdminUser {
  const AdminUser({required this.id, required this.username, required this.role, required this.offers, required this.createdAt});
  final String id, username, role;
  final int offers;
  final DateTime createdAt;
  factory AdminUser.fromJson(Map<String, dynamic> j) => AdminUser(
        id: j['id'] as String,
        username: j['username'] as String,
        role: j['role'] as String,
        offers: j['offers'] as int? ?? 0,
        createdAt: DateTime.parse(j['createdAt'] as String),
      );
}

/// Səsli / sərbəst mətn sorğusunun filtrləri (POST /assistant/parse).
class ParsedQuery {
  const ParsedQuery({
    required this.q, this.category, this.sub, this.maxPrice, this.sort, this.near = false, this.openNow = false,
    this.area, this.chips = const [], this.total = 0, this.relaxed = false,
  });
  final String q;
  final String? category, sub, sort;
  final double? maxPrice;
  final bool near, openNow, relaxed;
  final Area? area;
  final List<String> chips;
  final int total;
  factory ParsedQuery.fromJson(Map<String, dynamic> j) {
    final a = j['area'] as Map<String, dynamic>?;
    return ParsedQuery(
      q: j['q'] as String? ?? '',
      category: j['category'] as String?,
      sub: j['sub'] as String?,
      maxPrice: _numOrNull(j['maxPrice']),
      sort: j['sort'] as String?,
      near: j['near'] as bool? ?? false,
      openNow: j['openNow'] as bool? ?? false,
      area: a == null ? null : Area(a['name'] as String, (a['lat'] as num).toDouble(), (a['lon'] as num).toDouble()),
      chips: List<String>.from(j['chips'] as List? ?? const []),
      total: j['total'] as int? ?? 0,
      relaxed: j['relaxed'] as bool? ?? false,
    );
  }
}
