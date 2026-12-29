package app.swooll.android

import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.em

private const val NUMBER = """\d{1,4}(?:[.,]\d{1,2})?\s?(?:kg|lb)s?"""
private val TOKEN = Regex(
    listOf(
        """\*\*(?=\S)(.+?)(?<=\S)\*\*""",
        """==(?=\S)(.+?)(?<=\S)==""",
        """(?<![\w*])\*(?=[^\s*])([^*]*[^\s*])\*(?![\w*])""",
        """(?<![\w@./])(@[a-z0-9_]{3,30})(?!\w)""",
        """(?<![\w.,])($NUMBER\s?(?:\d{1,2}\s?)?[x×]\s?\d{1,3}|\d{1,2}\s?[x×]\s?\d{1,3}\s(?:@\s?)?$NUMBER)(?!\w|[.,]\d)""",
    ).joinToString("|"),
    RegexOption.IGNORE_CASE,
)
private val STYLES = listOf(
    SpanStyle(fontWeight = FontWeight.Bold),
    SpanStyle(textDecoration = TextDecoration.Underline),
    SpanStyle(fontStyle = FontStyle.Italic),
    SpanStyle(fontWeight = FontWeight.SemiBold),
    SpanStyle(fontWeight = FontWeight.Bold),
)
private val TITLE = Regex("""^#\s+(?=\S)""")
private val QUOTE = Regex("""^>\s+(?=\S)""")
private val BULLET = Regex("""^[-•]\s+(?=\S)""")

private fun AnnotatedString.Builder.line(text: String) {
    var from = 0
    for (match in TOKEN.findAll(text)) {
        append(text.substring(from, match.range.first))
        val kind = (1..STYLES.size).first { match.groups[it] != null }
        withStyle(STYLES[kind - 1]) { line(match.groupValues[kind], nested = kind <= 3) }
        from = match.range.last + 1
    }
    append(text.substring(from))
}

private fun AnnotatedString.Builder.line(text: String, nested: Boolean) = if (nested) line(text) else append(text).let {}

fun rich(text: String): AnnotatedString = buildAnnotatedString {
    text.split("\n").forEachIndexed { index, source ->
        if (index > 0) append("\n")
        when {
            TITLE.containsMatchIn(source) ->
                withStyle(SpanStyle(fontWeight = FontWeight.Bold, fontSize = 1.3.em)) { line(source.replace(TITLE, "")) }
            QUOTE.containsMatchIn(source) -> withStyle(SpanStyle(fontStyle = FontStyle.Italic)) { line(source.replace(QUOTE, "")) }
            else -> line(source.replace(BULLET, "• "))
        }
    }
}
