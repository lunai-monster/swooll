package app.swooll.core

import java.util.Locale
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class WeightsTest {
    @Test
    fun `plates are stacked heaviest first`() {
        assertEquals(listOf(25.0, 15.0), platesPerSide(100.0, WeightUnit.Kg))
        assertEquals(listOf(25.0, 5.0, 1.25), platesPerSide(82.5, WeightUnit.Kg))
        assertEquals(listOf(55.0, 35.0), platesPerSide(225.0, WeightUnit.Lb))
        assertEquals(emptyList(), platesPerSide(20.0, WeightUnit.Kg))
        assertEquals(emptyList(), platesPerSide(8.0, WeightUnit.Kg))
    }

    @Test
    fun `weights are read and shown in the local format`() {
        assertEquals("82,5", formatWeight(82.5, Locale.forLanguageTag("pt-BR")))
        assertEquals("100", formatWeight(100.0, Locale.US))
        assertEquals(82.5, parseWeight("82,5"))
        assertEquals(82.5, parseWeight(" 82.5 "))
        assertNull(parseWeight("abc"))
        assertNull(parseWeight("-1"))
        assertNull(parseWeight("NaN"))
    }
}
