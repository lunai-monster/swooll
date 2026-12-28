package app.swooll.core

import java.math.BigDecimal
import java.math.RoundingMode
import java.text.DecimalFormatSymbols
import java.util.Locale

enum class WeightUnit(val symbol: String, val bar: Double, val plates: List<Double>) {
    Kg("kg", 20.0, listOf(25.0, 20.0, 15.0, 10.0, 5.0, 2.5, 1.25)),
    Lb("lb", 45.0, listOf(55.0, 45.0, 35.0, 25.0, 10.0, 5.0, 2.5)),
}

fun platesPerSide(weight: Double, unit: WeightUnit): List<Double> {
    var rest = (weight - unit.bar) / 2
    val result = mutableListOf<Double>()
    for (plate in unit.plates) {
        while (rest + 0.01 >= plate) {
            result += plate
            rest -= plate
        }
    }
    return result
}

fun formatWeight(weight: Double, locale: Locale = Locale.getDefault()): String {
    val text = BigDecimal.valueOf(weight).setScale(2, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString()
    return text.replace('.', DecimalFormatSymbols.getInstance(locale).decimalSeparator)
}

fun parseWeight(text: String): Double? =
    text.trim().replace(',', '.').toDoubleOrNull()?.takeIf { it.isFinite() && it >= 0 }
