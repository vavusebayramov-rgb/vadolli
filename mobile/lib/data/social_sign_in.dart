import 'dart:io' show Platform;
import '../l10n/l10n.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:google_sign_in/google_sign_in.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';
import '../config.dart';

/// Provayderdən ID token alır (Google: Android Credential Manager / iOS; Apple: iOS).
/// Token serverə göndərilir və orada yoxlanır (POST /api/auth/google | /api/auth/apple).
class SocialSignIn {
  static bool _googleReady = false;

  static bool get appleSupported => !kIsWeb && Platform.isIOS;
  static bool get googleSupported => !kIsWeb && (Platform.isAndroid || Platform.isIOS);

  /// null qaytarırsa istifadəçi ləğv edib.
  static Future<String?> googleIdToken(String? serverClientIdFromMeta) async {
    final serverClientId = kGoogleServerClientId.isNotEmpty ? kGoogleServerClientId : serverClientIdFromMeta;
    if (serverClientId == null || serverClientId.isEmpty) {
      throw SocialSignInException(
          tr('Google ilə giriş hələ qoşulmayıb: serverdə GOOGLE_CLIENT_IDS təyin olunmalıdır (README → Google ilə giriş).'));
    }
    final g = GoogleSignIn.instance;
    if (!_googleReady) {
      await g.initialize(serverClientId: serverClientId);
      _googleReady = true;
    }
    try {
      final account = await g.authenticate(scopeHint: const ['email']);
      final token = account.authentication.idToken;
      if (token == null) throw SocialSignInException(tr('Google ID token qaytarmadı.'));
      return token;
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled) return null;
      throw SocialSignInException(e.code == GoogleSignInExceptionCode.clientConfigurationError
          ? tr('Google konfiqurasiyası səhvdir (paket adı / SHA-1 / client ID). README → Google ilə giriş.')
          : tr('Google ilə giriş alınmadı: {e}', {'e': e.description ?? e.code.name}));
    }
  }

  static Future<String?> appleIdToken() async {
    try {
      final c = await SignInWithApple.getAppleIDCredential(scopes: const [AppleIDAuthorizationScopes.email]);
      return c.identityToken;
    } on SignInWithAppleAuthorizationException catch (e) {
      if (e.code == AuthorizationErrorCode.canceled) return null;
      throw SocialSignInException(tr('Apple ilə giriş alınmadı: {e}', {'e': e.message}));
    }
  }

  static Future<void> signOut() async {
    if (_googleReady) await GoogleSignIn.instance.signOut();
  }
}

class SocialSignInException implements Exception {
  const SocialSignInException(this.message);
  final String message;
  @override
  String toString() => message;
}
