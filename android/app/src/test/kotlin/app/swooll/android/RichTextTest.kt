package app.swooll.android

import androidx.compose.ui.text.font.FontWeight
import org.junit.Assert.assertEquals
import org.junit.Test

class RichTextTest {
    @Test
    fun hidesMarkersAndKeepsText() {
        assertEquals("Dia bom\n• com @ana\nvai 100kg x 5", rich("# Dia **bom**\n- com ==@ana==\n*vai* 100kg x 5").text)
        assertEquals("A\n———\n☐ b\n☑ c d e", rich("## A\n---\n- [ ] b\n[x] ~~c~~ `d` [e](https://f.co)").text)
        assertEquals("5*5*5 ** a@ana.com", rich("5*5*5 ** a@ana.com").text)
    }

    @Test
    fun marksLiftsInBold() {
        val span = rich("Supino 5x5 100kg hoje").spanStyles.single()
        assertEquals(FontWeight.Bold, span.item.fontWeight)
        assertEquals(7 to 16, span.start to span.end)
    }
}
