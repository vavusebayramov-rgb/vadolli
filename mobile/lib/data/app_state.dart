import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../l10n/l10n.dart';
import '../utils/geo.dart';
import 'api.dart';
import 'social_sign_in.dart';
import 'models.dart';

/// Tətbiqin ümumi vəziyyəti: sessiya, lüğətlər, seçilmişlər və (yalnız cihazda saxlanılan) mövqe.
class AppState extends ChangeNotifier {
  AppState(this.api, this._prefs);

  final VadolliApi api;
  final SharedPreferences _prefs;
  static const _tokenKey = 'vadolli.token';
  static const _favKey = 'vadolli.fav';
  static const _langKey = 'vadolli.lang';

  Meta? meta;
  AppUser? user;
  GeoPoint? position;
  /// true: mövqe GPS-dən deyil, xəritədə əl ilə seçilib.
  bool positionManual = false;
  String? metaError;
  int revision = 0; // siyahıların yenilənməsi üçün
  late List<String> favorites = _prefs.getStringList(_favKey) ?? [];
  /// Oxunmamış bildirişlərin sayı (hesaba daxil olanda).
  int unread = 0;

  String get lang => currentLang;

  /// Dil: cihazın dili (az/en/tr/ru) və ya əvvəl seçilən. Kataloq adları da bu dilə keçir.
  Future<void> setLang(String l) async {
    currentLang = l;
    await _prefs.setString(_langKey, currentLang);
    bump();
  }

  Future<void> init() async {
    currentLang = _prefs.getString(_langKey) ?? WidgetsBinding.instance.platformDispatcher.locale.languageCode;
    api.token = _prefs.getString(_tokenKey);
    try {
      meta = await api.meta();
      metaError = null;
    } on ApiException catch (e) {
      metaError = e.message;
    }
    if (api.token != null) {
      try {
        user = await api.me();
      } on ApiException catch (e) {
        if (e.status == 401) await _setToken(null);
      }
    }
    await refreshUnread();
    notifyListeners();
  }

  Future<void> refreshUnread() async {
    if (user == null) {
      unread = 0;
      return;
    }
    try {
      final n = await api.unread();
      if (n != unread) {
        unread = n;
        notifyListeners();
      }
    } on ApiException {/* növbəti dəfə */}
  }

  Future<void> _setToken(String? t) async {
    api.token = t;
    t == null ? await _prefs.remove(_tokenKey) : await _prefs.setString(_tokenKey, t);
  }

  Future<void> signIn({required bool register, required String username, required String password}) async {
    final (token, u) = await api.authenticate(register: register, username: username, password: password);
    await _setToken(token);
    user = u;
    bump();
  }

  /// Google / Apple ID token-i ilə giriş (token serverdə yoxlanır).
  Future<void> signInSocial(String provider, String idToken) async {
    final (token, u) = await api.social(provider, idToken);
    await _setToken(token);
    user = u;
    bump();
  }

  Future<void> signOut() async {
    await _setToken(null);
    try {
      await SocialSignIn.signOut();
    } catch (_) {/* Google sessiyası yoxdursa problem deyil */}
    user = null;
    unread = 0;
    bump();
  }

  bool isFavorite(String id) => favorites.contains(id);

  Future<void> toggleFavorite(String id) async {
    favorites = isFavorite(id) ? (favorites.where((x) => x != id).toList()) : [id, ...favorites];
    notifyListeners();
    await _prefs.setStringList(_favKey, favorites);
  }

  Future<void> dropFavorites(Iterable<String> ids) async {
    favorites = favorites.where((x) => !ids.contains(x)).toList();
    notifyListeners();
    await _prefs.setStringList(_favKey, favorites);
  }

  void setPosition(GeoPoint? p, {bool manual = false}) {
    position = p;
    positionManual = p != null && manual;
    notifyListeners();
  }

  double? distanceTo(Offer o) =>
      position != null && o.hasLocation ? distanceMeters(position!, GeoPoint(o.lat!, o.lon!)).toDouble() : null;

  void bump() {
    revision++;
    notifyListeners();
  }
}

/// AppState-i ağaca ötürür: AppScope.of(context)
class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child}) : super(notifier: state);

  static AppState of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;
  static AppState read(BuildContext context) => context.getInheritedWidgetOfExactType<AppScope>()!.notifier!;
}
