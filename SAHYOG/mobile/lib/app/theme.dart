import 'package:flutter/material.dart';

/// Material 3 visual identity for SAHYOG — Detect. Verify. Respond.
abstract final class SahyogColors {
  static const Color navy950 = Color(0xFF061224);
  static const Color navy900 = Color(0xFF0B1D36);
  static const Color navy800 = Color(0xFF122C52);
  static const Color navy700 = Color(0xFF1A3A68);

  static const Color background = Color(0xFFF4F7FC);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surfaceAlt = Color(0xFFEEF3FA);
  static const Color border = Color(0xFFDCE5F0);

  static const Color ink = Color(0xFF0E1F38);
  static const Color inkMuted = Color(0xFF566B87);

  static const Color teal = Color(0xFF0D9488);
  static const Color tealBright = Color(0xFF2DD4BF);
  static const Color tealSoft = Color(0xFFD5F5F0);

  static const Color cyan = Color(0xFF06B6D4);
  static const Color cyanSoft = Color(0xFFCFFAFE);

  static const Color warning = Color(0xFFD97706);
  static const Color warningSoft = Color(0xFFFEF3C7);

  static const Color danger = Color(0xFFDC2626);
  static const Color dangerSoft = Color(0xFFFEE2E2);
}

abstract final class SahyogTheme {
  static ThemeData light() {
    const colorScheme = ColorScheme(
      brightness: Brightness.light,
      primary: SahyogColors.teal,
      onPrimary: Colors.white,
      primaryContainer: SahyogColors.tealSoft,
      onPrimaryContainer: SahyogColors.navy950,
      secondary: SahyogColors.navy800,
      onSecondary: Colors.white,
      secondaryContainer: SahyogColors.surfaceAlt,
      onSecondaryContainer: SahyogColors.ink,
      tertiary: SahyogColors.cyan,
      onTertiary: SahyogColors.navy950,
      tertiaryContainer: SahyogColors.cyanSoft,
      onTertiaryContainer: SahyogColors.navy950,
      error: SahyogColors.danger,
      onError: Colors.white,
      errorContainer: SahyogColors.dangerSoft,
      onErrorContainer: Color(0xFF7F1D1D),
      surface: SahyogColors.surface,
      onSurface: SahyogColors.ink,
      surfaceContainerHighest: SahyogColors.surfaceAlt,
      onSurfaceVariant: SahyogColors.inkMuted,
      outline: SahyogColors.border,
      outlineVariant: SahyogColors.border,
      shadow: Color(0x14081426),
      scrim: Color(0x88061224),
      inverseSurface: SahyogColors.navy900,
      onInverseSurface: Colors.white,
      inversePrimary: SahyogColors.tealBright,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: SahyogColors.background,
      appBarTheme: const AppBarTheme(
        backgroundColor: SahyogColors.navy950,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: Colors.white,
          fontSize: 18,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.3,
        ),
      ),
      cardTheme: CardThemeData(
        color: SahyogColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: SahyogColors.border),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: SahyogColors.surface,
        indicatorColor: SahyogColors.tealSoft,
        elevation: 3,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 11.5,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
            color: selected ? SahyogColors.navy950 : SahyogColors.inkMuted,
          );
        }),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
          textStyle: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          side: const BorderSide(color: SahyogColors.border),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          textStyle: const TextStyle(fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}
