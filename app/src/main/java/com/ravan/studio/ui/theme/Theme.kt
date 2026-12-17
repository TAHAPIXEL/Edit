package com.ravan.studio.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val Ink = Color(0xFF090B12)
private val Panel = Color(0xFF151925)
private val Mint = Color(0xFFB7F36B)

@Composable
fun RavanTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Mint, onPrimary = Color(0xFF17210A), secondary = Color(0xFF7EE0CA),
            background = Ink, surface = Panel, onBackground = Color(0xFFF4F5F7),
            onSurface = Color(0xFFF4F5F7), surfaceVariant = Color(0xFF202535),
            outline = Color(0xFF343B4B), error = Color(0xFFFF6F79)
        ),
        content = content
    )
}
