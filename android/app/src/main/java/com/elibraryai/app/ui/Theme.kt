package com.elibraryai.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight

// Same palette as the website (see docs/design-tokens.md).
object Brand {
    val Espresso = Color(0xFF49352A)
    val Cocoa = Color(0xFF8B5E3C)
    val Caramel = Color(0xFFC49A6C)
    val Cream = Color(0xFFF5EBDD)
    val Sage = Color(0xFFA3A17B)
    val WarmGray = Color(0xFF6B6258)

    val Primary = Espresso
    val Accent = Cocoa
    val Background = Cream
    val Surface = Color(0xFFFFF9F2)
    val Text = Espresso
    val Muted = WarmGray
    val Border = Color(0xFFE4D5C4)
    val Error = Color(0xFF9B2C2C)
    val ErrorBg = Color(0xFFF8E8E0)
    val Success = Color(0xFF5C5A3D)
    val SuccessBg = Color(0xFFE8E6D4)
    val Info = Espresso
    val InfoBg = Color(0xFFEDE8D6)
    val GuestBg = Caramel
    val GuestText = Espresso
    val PlannedBg = Sage
    val PlannedText = Color.White
}

private val base = Typography()
private val AppTypography = base.copy(
    headlineLarge = base.headlineLarge.copy(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Bold),
    headlineMedium = base.headlineMedium.copy(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Bold),
    titleLarge = base.titleLarge.copy(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Bold),
    titleMedium = base.titleMedium.copy(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.SemiBold),
)

@Composable
fun ELibraryTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = Brand.Primary,
            onPrimary = Color.White,
            secondary = Brand.Cocoa,
            onSecondary = Color.White,
            tertiary = Brand.Sage,
            onTertiary = Color.White,
            background = Brand.Background,
            onBackground = Brand.Text,
            surface = Brand.Surface,
            onSurface = Brand.Text,
            onSurfaceVariant = Brand.Muted,
            outline = Color(0xFFC9B8A4),
            outlineVariant = Brand.Border,
            error = Brand.Error,
            primaryContainer = Brand.Sage,
            onPrimaryContainer = Color.White,
            secondaryContainer = Brand.Caramel,
            onSecondaryContainer = Brand.Espresso,
            surfaceVariant = Color(0xFFF3EBD8),
        ),
        typography = AppTypography,
        content = content,
    )
}
