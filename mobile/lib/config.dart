/// API ünvanı build zamanı verilir:
///   flutter run --dart-define=API_URL=https://api.vadolli.app
/// Verilməyibsə Android emulyatoru üçün 10.0.2.2 (kompüterin localhost-u) istifadə olunur.
const String kApiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3000');

/// Demo rejimi: server olmadan, məlumat telefonda saxlanılır (--dart-define=DEMO=true).
const bool kDemoMode = bool.fromEnvironment('DEMO');
