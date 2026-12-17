import 'package:material_ui/material_ui.dart';
import 'tokens.dart';

ThemeData buildTheme(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: VColors.brand500,
    brightness: brightness,
  ).copyWith(
    primary: dark ? VColors.darkBrand : VColors.brand500,
    onPrimary: dark ? const Color(0xFF04211B) : Colors.white,
    primaryContainer: dark ? const Color(0xFF154037) : VColors.brand100,
    onPrimaryContainer: dark ? const Color(0xFF8BE3CE) : VColors.brand700,
    surface: dark ? VColors.darkSurface : VColors.surface,
    onSurface: dark ? VColors.darkInk : VColors.ink,
    onSurfaceVariant: dark ? VColors.darkMuted : VColors.muted,
    surfaceContainerLowest: dark ? VColors.darkBg : VColors.bg,
    surfaceContainerHighest: dark ? VColors.darkSurface2 : VColors.surface2,
    outlineVariant: dark ? VColors.darkBorder : VColors.border,
    outline: dark ? VColors.darkBorder : VColors.border,
    error: dark ? const Color(0xFFFF8A80) : VColors.danger,
  );
  final border = OutlineInputBorder(
    borderRadius: BorderRadius.circular(VRadius.md),
    borderSide: BorderSide(color: scheme.outlineVariant),
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: scheme.surfaceContainerLowest,
    visualDensity: VisualDensity.standard,
    materialTapTargetSize: MaterialTapTargetSize.padded,
    textTheme: Typography.material2021(platform: TargetPlatform.android).black.apply(
          bodyColor: scheme.onSurface,
          displayColor: scheme.onSurface,
        ).copyWith(
          headlineMedium: TextStyle(fontSize: 28, fontWeight: FontWeight.w800, letterSpacing: -0.8, color: scheme.onSurface, height: 1.15),
          titleLarge: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: scheme.onSurface),
          titleMedium: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: scheme.onSurface),
        ),
    appBarTheme: AppBarTheme(
      backgroundColor: scheme.surfaceContainerLowest,
      foregroundColor: scheme.onSurface,
      elevation: 0,
      scrolledUnderElevation: 0.5,
      centerTitle: false,
    ),
    cardTheme: CardThemeData(
      color: scheme.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(VRadius.lg),
        side: BorderSide(color: scheme.outlineVariant),
      ),
      clipBehavior: Clip.antiAlias,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: scheme.surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: VSpace.s4, vertical: VSpace.s3 + 2),
      border: border,
      enabledBorder: border,
      focusedBorder: border.copyWith(borderSide: BorderSide(color: scheme.primary, width: 2)),
      errorBorder: border.copyWith(borderSide: BorderSide(color: scheme.error)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(kTapTarget, 52),
        shape: const StadiumBorder(),
        textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(kTapTarget, 48),
        shape: const StadiumBorder(),
        side: BorderSide(color: scheme.outlineVariant),
        foregroundColor: scheme.onSurface,
        textStyle: const TextStyle(fontWeight: FontWeight.w600),
      ),
    ),
    chipTheme: ChipThemeData(
      shape: const StadiumBorder(),
      side: BorderSide(color: scheme.outlineVariant),
      backgroundColor: scheme.surface,
      selectedColor: scheme.onSurface,
      labelStyle: TextStyle(fontWeight: FontWeight.w600, color: scheme.onSurface),
      secondaryLabelStyle: TextStyle(fontWeight: FontWeight.w600, color: scheme.surface),
      checkmarkColor: scheme.surface,
      padding: const EdgeInsets.symmetric(horizontal: VSpace.s2, vertical: VSpace.s2),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: scheme.surface,
      indicatorColor: scheme.primaryContainer,
      labelTextStyle: WidgetStateProperty.all(const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
      height: 68,
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: scheme.surface,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(VRadius.xl))),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
    dividerTheme: DividerThemeData(color: scheme.outlineVariant, space: 1),
  );
}
