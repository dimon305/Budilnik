package ru.dimon.alarm.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object IosPalette {
    val white = Color(0xFFFFFFFF)
    val blue = Color(0xFF007AFF)
    val card = Color(0xFFF0F6FF)
    val chip = Color(0xFFE3EEFF)
    val textDark = Color(0xFF1C1C1E)
    val textSecondary = Color(0xFF8E8E93)
    val danger = Color(0xFFFF3B30)
}

@Composable
fun AlarmTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = IosPalette.blue,
            onPrimary = IosPalette.white,
            primaryContainer = IosPalette.chip,
            onPrimaryContainer = IosPalette.textDark,
            secondary = IosPalette.blue,
            onSecondary = IosPalette.white,
            background = IosPalette.white,
            onBackground = IosPalette.textDark,
            surface = IosPalette.card,
            onSurface = IosPalette.textDark,
            surfaceVariant = IosPalette.chip,
            onSurfaceVariant = IosPalette.textDark,
            outline = IosPalette.textSecondary,
            error = IosPalette.danger,
        ),
        content = content,
    )
}
