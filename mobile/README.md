# Vadolli Mobil (Flutter)

```bash
flutter pub get
flutter run --dart-define=API_URL=http://10.0.2.2:3000      # Android emulyatoru → kompüterdəki API
flutter build apk --release --dart-define=API_URL=https://api.example.com
flutter analyze && flutter test
```

```
lib/
├── main.dart, app.dart          # tətbiq, alt naviqasiya
├── config.dart                  # API_URL (--dart-define)
├── theme/                       # tokens.dart (veb ilə eyni), app_theme.dart
├── data/                        # models, api (http), app_state (sessiya, seçilmişlər, GPS)
├── screens/                     # kəşf, detal/müqayisə/şikayət, giriş, forma, elanlarım, seçilmişlər, moderasiya
├── widgets/                     # kart, nişanlar, boş vəziyyət
└── utils/                       # geo (Haversine), format
```

Qeyd: Flutter 3.50-də Material `package:material_ui/material_ui.dart` paketindən import olunur.
