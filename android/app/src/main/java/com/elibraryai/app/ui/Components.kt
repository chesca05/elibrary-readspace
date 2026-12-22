@file:OptIn(ExperimentalMaterial3Api::class)

package com.elibraryai.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.elibraryai.app.data.BookDto

enum class BannerKind { Error, Success, Info }

@Composable
fun Banner(text: String, kind: BannerKind, modifier: Modifier = Modifier) {
    val (bg, fg) = when (kind) {
        BannerKind.Error -> Brand.ErrorBg to Brand.Error
        BannerKind.Success -> Brand.SuccessBg to Brand.Success
        BannerKind.Info -> Brand.InfoBg to Brand.Info
    }
    Surface(color = bg, shape = RoundedCornerShape(10.dp), modifier = modifier.fillMaxWidth()) {
        Text(text, color = fg, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(12.dp))
    }
}

@Composable
fun ModeBadge(text: String, bg: Color, fg: Color, modifier: Modifier = Modifier) {
    Surface(color = bg, shape = RoundedCornerShape(50), modifier = modifier) {
        Text(
            text, color = fg, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold,
            maxLines = 1, overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
        )
    }
}

// A labelled text box with an error message under it. Password boxes get a Show/Hide button.
@Composable
fun AppField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    error: String?,
    modifier: Modifier = Modifier,
    keyboardType: KeyboardType = KeyboardType.Text,
    imeAction: ImeAction = ImeAction.Next,
    isPassword: Boolean = false,
) {
    var visible by remember { mutableStateOf(false) }
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        isError = error != null,
        supportingText = { if (error != null) Text(error) },
        singleLine = true,
        visualTransformation = if (isPassword && !visible) PasswordVisualTransformation() else VisualTransformation.None,
        keyboardOptions = KeyboardOptions(
            keyboardType = if (isPassword) KeyboardType.Password else keyboardType,
            imeAction = imeAction,
        ),
        trailingIcon = if (isPassword) {
            { TextButton(onClick = { visible = !visible }) { Text(if (visible) "Hide" else "Show") } }
        } else null,
        modifier = modifier.fillMaxWidth(),
    )
}

@Composable
fun AppButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    busy: Boolean = false,
    container: Color = Brand.Primary,
    content: Color = Color.White,
) {
    Button(
        onClick = onClick,
        enabled = !busy,
        shape = RoundedCornerShape(10.dp),
        colors = ButtonDefaults.buttonColors(containerColor = container, contentColor = content),
        modifier = modifier.fillMaxWidth().heightIn(min = 48.dp),
    ) {
        if (busy) {
            CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = content)
            Spacer(Modifier.width(8.dp))
        }
        Text(text, fontWeight = FontWeight.SemiBold)
    }
}

// ---- Books ----------------------------------------------------------------------------

// Same colours and formula as the website's BookCover so both apps look alike.
private val CoverColors = listOf(
    Color(0xFF49352A), Color(0xFF8B5E3C), Color(0xFF6B4F32), Color(0xFF6F6E4E),
    Color(0xFF5C3D2E), Color(0xFF7C4A2A), Color(0xFF4A3B2A), Color(0xFF8A6240),
)

fun coverColor(category: String): Color {
    var h = 0L
    for (ch in category) h = (h * 31 + ch.code) and 0xFFFFFFFFL // unsigned 32-bit, like the web version
    return CoverColors[(h % CoverColors.size).toInt()]
}

// Phase 1 draws placeholder covers (no copyrighted artwork). Real cover images arrive with the Phase 2 catalog.
@Composable
fun BookCover(book: BookDto, modifier: Modifier = Modifier) {
    val url = book.coverUrl
    if (!url.isNullOrBlank()) {
        AsyncImage(
            model = url,
            contentDescription = "Cover of ${book.title.orEmpty()}",
            contentScale = ContentScale.Crop,
            modifier = modifier.fillMaxWidth().aspectRatio(2f / 3f),
        )
        return
    }
    Box(
        modifier = modifier
            .fillMaxWidth()
            .aspectRatio(2f / 3f)
            .background(coverColor(book.category.orEmpty()))
            .padding(12.dp),
    ) {
        Column(modifier = Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
            Text(
                book.title.orEmpty(), color = Color.White, fontFamily = FontFamily.SansSerif,
                fontWeight = FontWeight.Bold, fontSize = 16.sp, maxLines = 5, overflow = TextOverflow.Ellipsis,
            )
            Text(
                book.author.orEmpty().uppercase(), color = Color.White.copy(alpha = 0.9f),
                fontSize = 11.sp, letterSpacing = 0.5.sp, maxLines = 2, overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
fun BookCard(book: BookDto, modifier: Modifier = Modifier, onClick: (() -> Unit)? = null) {
    Card(
        modifier = modifier.fillMaxWidth(),
        onClick = { onClick?.invoke() },
        enabled = onClick != null,
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = Brand.Surface),
        border = BorderStroke(1.dp, Brand.Border),
    ) {
        Column {
            BookCover(book)
            Column(modifier = Modifier.padding(10.dp)) {
                Text(
                    book.title.orEmpty(), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary,
                    fontSize = 15.sp, maxLines = 2, overflow = TextOverflow.Ellipsis,
                )
                Text(book.author.orEmpty(), style = MaterialTheme.typography.bodySmall, color = Brand.Muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Spacer(Modifier.size(6.dp))
                Surface(color = Brand.Sage.copy(alpha = 0.22f), shape = RoundedCornerShape(8.dp)) {
                    Text(
                        book.category.orEmpty(), color = Brand.Espresso, fontSize = 11.sp,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                    )
                }
            }
        }
    }
}
