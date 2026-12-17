import 'package:material_ui/material_ui.dart';

/// Vadolli dizayn tokenləri — web/src/styles/tokens.css ilə eyni dəyərlər.
abstract final class VColors {
  static const brand50 = Color(0xFFE8F5F1);
  static const brand100 = Color(0xFFCDEAE1);
  static const brand500 = Color(0xFF0A7D68);
  static const brand600 = Color(0xFF086A58);
  static const brand700 = Color(0xFF075646);
  static const accent = Color(0xFFF2A33A);

  static const bg = Color(0xFFF5F7F6);
  static const surface = Color(0xFFFFFFFF);
  static const surface2 = Color(0xFFEEF3F1);
  static const ink = Color(0xFF10241F);
  static const ink2 = Color(0xFF3D524C);
  static const muted = Color(0xFF5B6F69);
  static const border = Color(0xFFDCE5E1);

  static const success = Color(0xFF137A4B);
  static const successBg = Color(0xFFE3F4EA);
  static const warning = Color(0xFF8A5A00);
  static const warningBg = Color(0xFFFFF2D6);
  static const danger = Color(0xFFB3261E);
  static const dangerBg = Color(0xFFFCE8E6);
  static const neutral = Color(0xFF4D5B57);
  static const neutralBg = Color(0xFFECEFEE);

  // Tünd rejim
  static const darkBg = Color(0xFF0E1A17);
  static const darkSurface = Color(0xFF15231F);
  static const darkSurface2 = Color(0xFF1C2E29);
  static const darkInk = Color(0xFFE8F1EE);
  static const darkMuted = Color(0xFF9AB0A9);
  static const darkBorder = Color(0xFF2A3E38);
  static const darkBrand = Color(0xFF3CC2A4);
}

/// 4/8pt aralıq şəbəkəsi
abstract final class VSpace {
  static const s1 = 4.0, s2 = 8.0, s3 = 12.0, s4 = 16.0, s5 = 20.0, s6 = 24.0, s8 = 32.0, s12 = 48.0;
}

abstract final class VRadius {
  static const sm = 8.0, md = 12.0, lg = 16.0, xl = 24.0, full = 999.0;
}

/// Minimum toxunma sahəsi (Material: 48dp)
const double kTapTarget = 48;
