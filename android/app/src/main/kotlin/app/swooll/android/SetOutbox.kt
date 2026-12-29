package app.swooll.android

import android.content.SharedPreferences
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import app.swooll.core.ApiException
import app.swooll.core.Exercise
import app.swooll.core.SwoollApi
import app.swooll.core.SwoollJson
import app.swooll.core.WeightUnit
import app.swooll.core.WorkoutSet
import java.util.UUID
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable

@Serializable
data class QueuedSet(
    val id: String,
    val accountId: String,
    val workoutId: String,
    val exercise: Exercise,
    val weight: Double,
    val unit: WeightUnit,
    val reps: Int,
)

class SetOutbox(
    private val prefs: SharedPreferences,
    private val api: SwoollApi,
    private val accountId: () -> String?,
    private val scope: CoroutineScope,
) {
    private var worker: Job? = null

    var queued by mutableStateOf(
        prefs.getString(FIELD, null)
            ?.let { runCatching { SwoollJson.decodeFromString<List<QueuedSet>>(it) }.getOrNull() }.orEmpty(),
    )
        private set

    val delivered = MutableSharedFlow<WorkoutSet>(extraBufferCapacity = 32)
    val rejected = MutableSharedFlow<ApiException>(extraBufferCapacity = 8)

    fun add(workoutId: String, exercise: Exercise, weight: Double, unit: WeightUnit, reps: Int) {
        val account = accountId() ?: return
        store(queued + QueuedSet(UUID.randomUUID().toString(), account, workoutId, exercise, weight, unit, reps))
        flush()
    }

    fun of(workoutId: String) = queued.filter { it.workoutId == workoutId }

    fun flush() {
        if (worker?.isActive == true) return
        worker = scope.launch {
            var wait = 1_000L
            while (true) {
                val account = accountId() ?: break
                store(queued.filter { it.accountId == account })
                val next = queued.firstOrNull() ?: break
                try {
                    val set = api.addSet(next.workoutId, next.exercise.id, next.weight, next.unit, next.reps, next.id)
                    delivered.emit(set)
                    store(queued.filterNot { it.id == next.id })
                    wait = 1_000L
                } catch (error: ApiException) {
                    if (error.status == 401) break
                    if (error.status >= 500 || error.status == 429) {
                        delay(wait)
                        wait = (wait * 2).coerceAtMost(30_000L)
                    } else {
                        store(queued.filterNot { it.id == next.id })
                        rejected.emit(error)
                    }
                } catch (_: java.io.IOException) {
                    delay(wait)
                    wait = (wait * 2).coerceAtMost(15_000L)
                }
            }
        }
    }

    private fun store(next: List<QueuedSet>) {
        if (next == queued) return
        queued = next
        prefs.edit { putString(FIELD, SwoollJson.encodeToString(next)) }
    }

    private companion object {
        const val FIELD = "sets"
    }
}
