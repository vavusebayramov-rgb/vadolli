/// API ünvanı build zamanı verilir:
///   flutter run --dart-define=API_URL=https://api.vadolli.app
/// Verilməyibsə Android emulyatoru üçün 10.0.2.2 (kompüterin localhost-u) istifadə olunur.
const String kApiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3000');

/// Demo rejimi: server olmadan, məlumat telefonda saxlanılır (--dart-define=DEMO=true).
const bool kDemoMode = bool.fromEnvironment('DEMO');

/// Google "Web" OAuth client ID (serverClientId). Verilməyibsə serverin /api/meta cavabından götürülür.
///   --dart-define=GOOGLE_SERVER_CLIENT_ID=1234-abc.apps.googleusercontent.com
const String kGoogleServerClientId = String.fromEnvironment('GOOGLE_SERVER_CLIENT_ID');
