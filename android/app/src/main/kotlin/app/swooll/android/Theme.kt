package app.swooll.android

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp

object Plate {
    val Red = Color(0xFFE0383E)
    val Blue = Color(0xFF2F6FD6)
    val Yellow = Color(0xFFF2B632)
    val Green = Color(0xFF2E9E5B)
    val Steel = Color(0xFF9AA1A9)

    fun color(weight: Double): Color = when (weight) {
        25.0, 55.0 -> Red
        20.0, 45.0 -> Blue
        15.0, 35.0 -> Yellow
        10.0 -> Green
        else -> Steel
    }
}

private val Dark = darkColorScheme(
    primary = Color(0xFFFF6B66),
    onPrimary = Color(0xFF2B0506),
    primaryContainer = Color(0xFF5A1518),
    onPrimaryContainer = Color(0xFFFFDAD7),
    secondary = Color(0xFFC5CAD1),
    onSecondary = Color(0xFF23272C),
    secondaryContainer = Color(0xFF33383F),
    onSecondaryContainer = Color(0xFFE3E6EA),
    tertiary = Plate.Yellow,
    onTertiary = Color(0xFF2C1F00),
    tertiaryContainer = Color(0xFF4A3700),
    onTertiaryContainer = Color(0xFFFFE09A),
    background = Color(0xFF16181B),
    onBackground = Color(0xFFECEEF0),
    surface = Color(0xFF16181B),
    onSurface = Color(0xFFECEEF0),
    surfaceVariant = Color(0xFF2A2E33),
    onSurfaceVariant = Color(0xFFABB2BA),
    surfaceContainerLowest = Color(0xFF101214),
    surfaceContainerLow = Color(0xFF1B1E22),
    surfaceContainer = Color(0xFF1F2327),
    surfaceContainerHigh = Color(0xFF272B30),
    surfaceContainerHighest = Color(0xFF30353B),
    outline = Color(0xFF7C848D),
    outlineVariant = Color(0xFF33383E),
)

private val Light = lightColorScheme(
    primary = Color(0xFFC0242B),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFFFDAD7),
    onPrimaryContainer = Color(0xFF410005),
    secondary = Color(0xFF4A5159),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFDFE3E8),
    onSecondaryContainer = Color(0xFF1E2329),
    tertiary = Color(0xFF7A5900),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFFDF9A),
    onTertiaryContainer = Color(0xFF261A00),
    background = Color(0xFFF7F8F9),
    onBackground = Color(0xFF191C1F),
    surface = Color(0xFFF7F8F9),
    onSurface = Color(0xFF191C1F),
    surfaceVariant = Color(0xFFE2E5E9),
    onSurfaceVariant = Color(0xFF555C64),
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFF1F3F5),
    surfaceContainer = Color(0xFFEBEEF1),
    surfaceContainerHigh = Color(0xFFE5E8EC),
    surfaceContainerHighest = Color(0xFFDFE3E7),
    outline = Color(0xFF757D86),
    outlineVariant = Color(0xFFD3D8DD),
)

val Numbers = TextStyle(fontWeight = FontWeight.Black, fontFeatureSettings = "tnum")

private val Type = Typography().run {
    copy(
        displaySmall = displaySmall.copy(fontWeight = FontWeight.Black, letterSpacing = (-0.03).em),
        headlineMedium = headlineMedium.copy(fontWeight = FontWeight.ExtraBold, letterSpacing = (-0.02).em),
        headlineSmall = headlineSmall.copy(fontWeight = FontWeight.ExtraBold, letterSpacing = (-0.02).em),
        titleLarge = titleLarge.copy(fontWeight = FontWeight.Bold, letterSpacing = (-0.01).em),
        titleMedium = titleMedium.copy(fontWeight = FontWeight.Bold),
        bodyLarge = bodyLarge.copy(lineHeight = 23.sp),
    )
}

@Composable
fun SwoollTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (dark) Dark else Light,
        typography = Type,
        shapes = Shapes(
            small = RoundedCornerShape(6.dp),
            medium = RoundedCornerShape(10.dp),
            large = RoundedCornerShape(14.dp),
        ),
        content = content,
    )
}
