package app.swooll.android

import android.os.SystemClock
import android.text.format.DateUtils
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewModelScope
import app.swooll.core.Exercise
import app.swooll.core.LiveEvent
import app.swooll.core.User
import app.swooll.core.WeightUnit
import app.swooll.core.Workout
import app.swooll.core.WorkoutSet
import app.swooll.core.body
import app.swooll.core.decode
import app.swooll.core.formatWeight
import app.swooll.core.int
import app.swooll.core.parseWeight
import app.swooll.core.text
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

data class Cheer(val id: Long, val emoji: String, val name: String)

class WorkoutModel(app: SwoollApp, private val id: String) : ScreenModel(app) {
    private val topic = "workout:$id"
    private var cheerCount = 0L

    var workout by mutableStateOf(session.live.firstOrNull { it.id == id })
        private set
    var gone by mutableStateOf(false)
        private set
    var viewers by mutableIntStateOf(0)
        private set
    var cheers by mutableStateOf(emptyList<Cheer>())
        private set
    var restEnds by mutableLongStateOf(0L)
        private set
    var restLength by mutableIntStateOf(0)
        private set
    val exercises: List<Exercise> get() = app.exercises
    val queued get() = app.outbox.of(id)
    val mine: Boolean get() = workout?.user?.id == session.account?.id

    init {
        viewModelScope.launch { socket.topic(topic).collect(::receive) }
        viewModelScope.launch {
            app.outbox.delivered.collect { set -> if (set.workoutId == id) workout = workout?.adding(set) }
        }
        viewModelScope.launch { app.outbox.rejected.collect { error = it } }
        quietly { app.loadExercises() }
        app.outbox.flush()
    }

    private suspend fun receive(event: LiveEvent) {
        when (event) {
            is LiveEvent.Joined -> {
                workout = event.state.decode("workout")
                if (app.exercises.isEmpty()) quietly { app.loadExercises() }
            }
            is LiveEvent.Refused -> gone = true
            is LiveEvent.Closed -> gone = true
            is LiveEvent.Received -> when (event.name) {
                "set.added" -> workout = workout?.adding(event.payload.decode<WorkoutSet>("set"))
                "set.deleted" -> event.payload.text("id")?.let { workout = workout?.removing(it) }
                "workout.viewers" -> viewers = event.payload.int("count") ?: 0
                "workout.rest" -> {
                    restLength = event.payload.int("seconds") ?: 0
                    restEnds = SystemClock.elapsedRealtime() + restLength * 1_000L
                }
                "workout.cheer" -> cheered(Cheer(++cheerCount, event.payload.text("emoji").orEmpty(), event.payload.decode<User>("user").name))
                "workout.finished" -> workout = event.payload.decode("workout")
                "workout.deleted", "access.revoked" -> gone = true
            }
        }
    }

    private fun cheered(cheer: Cheer) {
        cheers = (cheers + cheer).takeLast(4)
        viewModelScope.launch {
            delay(4_000)
            cheers = cheers.filterNot { it.id == cheer.id }
        }
    }

    fun add(exercise: Exercise, weight: Double, unit: WeightUnit, reps: Int) = app.outbox.add(id, exercise, weight, unit, reps)

    fun remove(set: WorkoutSet) {
        quietly { api.deleteSet(id, set.id) }
    }

    fun rest(seconds: Int) {
        restLength = seconds
        restEnds = SystemClock.elapsedRealtime() + seconds * 1_000L
        socket.signal(topic, "rest", body("seconds" to seconds))
    }

    fun skipRest() {
        restEnds = 0
    }

    fun cheer(emoji: String) {
        quietly { socket.push(topic, "cheer", body("emoji" to emoji)) }
    }

    fun finish(share: Boolean, text: String, visibility: String, done: () -> Unit) = act {
        if (queued.isNotEmpty()) {
            notice = R.string.finish_waiting
            return@act
        }
        if (workout?.finishedAt == null) workout = api.finishWorkout(id)
        if (share) api.createPost(text.trim(), visibility, emptyList(), id)
        done()
    }

    fun discard(done: () -> Unit) = act {
        api.deleteWorkout(id)
        done()
    }
}

@Composable
fun WorkoutScreen(id: String, nav: Navigator) {
    val model = model(id) { WorkoutModel(it, id) }
    val unit = LocalApp.current.session.account?.unit ?: WeightUnit.Kg
    val workout = model.workout
    val editing = workout != null && model.mine && workout.finishedAt == null && !model.gone
    var finishing by rememberSaveable { mutableStateOf(false) }

    if (editing) {
        val view = LocalView.current
        DisposableEffect(view) {
            view.keepScreenOn = true
            onDispose { view.keepScreenOn = false }
        }
    }
    Screen(
        workout?.title ?: stringResource(R.string.train_default),
        model,
        onBack = nav::back,
        actions = {
            if (editing) {
                FilledTonalButton(onClick = { finishing = true }, modifier = Modifier.padding(end = 8.dp)) { Text(stringResource(R.string.finish)) }
            }
        },
        bottom = {
            when {
                editing -> SetEditor(model, workout, unit)
                workout != null && workout.finishedAt == null && !model.gone -> CheerBar(model::cheer)
            }
        },
    ) { padding ->
        when {
            model.gone -> Column(Modifier.padding(padding)) { Empty(R.string.workout_gone) }
            workout == null -> Loading(Modifier.padding(padding))
            else -> Box(Modifier.padding(padding).fillMaxSize()) {
                SetList(model, workout, unit, editing, nav)
                Column(Modifier.align(Alignment.BottomCenter).padding(12.dp), Arrangement.spacedBy(6.dp), Alignment.CenterHorizontally) {
                    model.cheers.forEach { cheer ->
                        Surface(color = MaterialTheme.colorScheme.inverseSurface, shape = MaterialTheme.shapes.large) {
                            Text("${cheer.emoji} ${cheer.name}", Modifier.padding(14.dp, 8.dp))
                        }
                    }
                }
            }
        }
    }
    if (finishing && workout != null) {
        FinishSheet(model, workout, { finishing = false }) { finishing = false; nav.back() }
    }
}

@Composable
private fun SetList(model: WorkoutModel, workout: Workout, unit: WeightUnit, editing: Boolean, nav: Navigator) {
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 24.dp)) {
        item(key = "stats") {
            Column(Modifier.padding(16.dp, 8.dp), Arrangement.spacedBy(12.dp)) {
                if (!model.mine) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Avatar(workout.user.name, workout.user.avatarUrl, size = 32.dp)
                        TextButton(onClick = { nav.open(ProfileKey(workout.user.username)) }) { Text(workout.user.name) }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(28.dp), verticalAlignment = Alignment.Bottom) {
                    Stat(stringResource(R.string.time), elapsed(workout.startedAt, workout.finishedAt))
                    Stat(stringResource(R.string.volume), "${formatWeight(workout.volume(unit))} ${unit.symbol}")
                    if (workout.finishedAt == null) LiveBadge() else Text(stringResource(R.string.finished), color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                if (model.viewers > 0) {
                    Text(
                        pluralStringResource(R.plurals.viewers, model.viewers, model.viewers),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
        if (model.restEnds > 0) item(key = "rest") { RestTimer(model) }
        if (workout.sets.isEmpty() && model.queued.isEmpty()) item(key = "none") { Empty(R.string.set_none) }
        workout.sets.groupBy { it.exercise.id }.values.sortedByDescending { group -> group.maxOf { it.createdAt } }.forEach { group ->
            item(key = "title-${group.first().exercise.id}") { Section(group.first().exercise.name) }
            items(group, key = { it.id }) { set ->
                Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 4.dp).height(44.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
                    Text(stringResource(R.string.set_line, formatWeight(set.weight(unit)), unit.symbol, set.reps), style = Numbers.copy(fontSize = 18.sp, fontWeight = FontWeight.Bold))
                    if (set.isPr) PrBadge()
                    Box(Modifier.weight(1f))
                    if (editing) {
                        IconButton(onClick = { model.remove(set) }) {
                            Icon(Icons.Rounded.Close, stringResource(R.string.set_delete), Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
        if (model.mine) {
            items(model.queued, key = { "queued-${it.id}" }) { set ->
                Row(Modifier.fillMaxWidth().padding(16.dp, 10.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
                    Icon(Icons.Rounded.CloudOff, stringResource(R.string.set_waiting), Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(
                        "${set.exercise.name}: ${stringResource(R.string.set_line, formatWeight(set.weight), set.unit.symbol, set.reps)}",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun Stat(label: String, value: String) {
    Column {
        Text(value, style = Numbers.copy(fontSize = 26.sp))
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun RestTimer(model: WorkoutModel) {
    val haptic = LocalHapticFeedback.current
    var left by remember { mutableLongStateOf(model.restEnds - SystemClock.elapsedRealtime()) }
    LaunchedEffect(model.restEnds) {
        while (model.restEnds > 0) {
            left = model.restEnds - SystemClock.elapsedRealtime()
            if (left <= 0) {
                if (model.mine) haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                model.skipRest()
                break
            }
            delay(200)
        }
    }
    val progress by animateFloatAsState((left / (model.restLength * 1_000f)).coerceIn(0f, 1f), label = "rest")
    Column(Modifier.fillMaxWidth().padding(16.dp, 8.dp), Arrangement.spacedBy(6.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(stringResource(R.string.rest))
            Text(DateUtils.formatElapsedTime((left.coerceAtLeast(0) + 999) / 1_000), style = Numbers.copy(fontSize = 22.sp))
        }
        LinearProgressIndicator({ progress }, Modifier.fillMaxWidth(), color = MaterialTheme.colorScheme.tertiary)
    }
}

@Composable
private fun SetEditor(model: WorkoutModel, workout: Workout, unit: WeightUnit) {
    var exerciseId by rememberSaveable { mutableStateOf(workout.sets.lastOrNull()?.exercise?.id) }
    var weight by rememberSaveable { mutableStateOf(formatWeight(workout.sets.lastOrNull()?.weight(unit) ?: unit.bar)) }
    var reps by rememberSaveable { mutableIntStateOf(workout.sets.lastOrNull()?.reps ?: 8) }
    var picking by rememberSaveable { mutableStateOf(false) }
    val haptic = LocalHapticFeedback.current
    val exercise = model.exercises.firstOrNull { it.id == exerciseId }
    val amount = parseWeight(weight)
    val step = if (unit == WeightUnit.Lb) 5.0 else 2.5

    Surface(color = MaterialTheme.colorScheme.surfaceContainer) {
        Column(Modifier.navigationBarsPadding().imePadding().padding(16.dp, 12.dp), Arrangement.spacedBy(10.dp)) {
            OutlinedButton(onClick = { picking = true }, shape = MaterialTheme.shapes.medium, modifier = Modifier.fillMaxWidth()) {
                Text(exercise?.name ?: stringResource(R.string.exercise_pick), Modifier.weight(1f), maxLines = 1)
                Icon(Icons.Rounded.ExpandMore, null)
            }
            if (exercise?.equipment == "barbell" && amount != null) Barbell(amount, unit)
            Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(16.dp)) {
                val weightLabel = "${stringResource(R.string.weight)} (${unit.symbol})"
                Stepper(
                    weightLabel, weight, { weight = it.take(7) }, KeyboardType.Decimal, Modifier.weight(1f),
                    { weight = formatWeight(((amount ?: 0.0) - step).coerceAtLeast(0.0)) },
                    { weight = formatWeight((amount ?: 0.0) + step) },
                )
                Stepper(
                    stringResource(R.string.reps), if (reps == 0) "" else "$reps",
                    { typed -> reps = typed.filter(Char::isDigit).take(3).toIntOrNull() ?: 0 },
                    KeyboardType.Number, Modifier.weight(1f),
                    { reps = (reps - 1).coerceAtLeast(1) }, { reps += 1 },
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Column {
                    Text(
                        stringResource(R.string.rest),
                        Modifier.padding(start = 12.dp),
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Row {
                        listOf(60, 90, 120).forEach { seconds ->
                            val label = "${stringResource(R.string.rest)} ${stringResource(R.string.rest_seconds, seconds)}"
                            TextButton(
                                onClick = { model.rest(seconds) },
                                contentPadding = PaddingValues(0.dp),
                                modifier = Modifier.width(52.dp).semantics { contentDescription = label },
                            ) { Text(stringResource(R.string.rest_seconds, seconds)) }
                        }
                    }
                }
                Button(
                    onClick = {
                        model.add(exercise!!, amount!!, unit, reps)
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                    },
                    enabled = exercise != null && amount != null && reps > 0,
                    shape = MaterialTheme.shapes.medium,
                    contentPadding = PaddingValues(12.dp),
                    modifier = Modifier.weight(1f).height(52.dp),
                ) { Text(stringResource(R.string.set_add), maxLines = 1) }
            }
        }
    }
    if (picking) {
        PickerSheet(model.exercises.map { it.id to it.name }, R.string.exercise_pick, R.string.exercise_none, { picking = false }) { picked ->
            exerciseId = picked
            workout.sets.lastOrNull { it.exercise.id == picked }?.let {
                weight = formatWeight(it.weight(unit))
                reps = it.reps
            }
            picking = false
        }
    }
}

@Composable
private fun Stepper(
    label: String, value: String, onChange: (String) -> Unit, keyboard: KeyboardType, modifier: Modifier, onLess: () -> Unit, onMore: () -> Unit,
) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Row(verticalAlignment = Alignment.CenterVertically) {
            FilledTonalIconButton(onClick = onLess, modifier = Modifier.size(40.dp)) { Icon(Icons.Rounded.Remove, stringResource(R.string.decrease, label)) }
            OutlinedTextField(
                value = value,
                onValueChange = onChange,
                singleLine = true,
                textStyle = Numbers.copy(fontSize = 20.sp, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurface),
                keyboardOptions = KeyboardOptions(keyboardType = keyboard),
                modifier = Modifier.weight(1f).padding(horizontal = 4.dp).semantics { contentDescription = label },
            )
            FilledTonalIconButton(onClick = onMore, modifier = Modifier.size(40.dp)) { Icon(Icons.Rounded.Add, stringResource(R.string.increase, label)) }
        }
    }
}

@Composable
private fun CheerBar(onCheer: (String) -> Unit) {
    Surface(color = MaterialTheme.colorScheme.surfaceContainer) {
        Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(8.dp), Arrangement.SpaceEvenly) {
            listOf("💪", "🔥", "👏", "🚀", "🐐").forEach { emoji ->
                val label = stringResource(R.string.cheer, emoji)
                TextButton(onClick = { onCheer(emoji) }, modifier = Modifier.width(64.dp).semantics { contentDescription = label }) {
                    Text(emoji, fontSize = 26.sp)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun FinishSheet(model: WorkoutModel, workout: Workout, onDismiss: () -> Unit, onDone: () -> Unit) {
    var text by rememberSaveable { mutableStateOf("") }
    var visibility by rememberSaveable { mutableStateOf(workout.visibility) }
    var discarding by rememberSaveable { mutableStateOf(false) }
    val waiting = model.queued.isNotEmpty()
    ModalBottomSheet(onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
        Column(Modifier.padding(horizontal = 24.dp).padding(bottom = 24.dp), Arrangement.spacedBy(14.dp)) {
            Text(stringResource(R.string.finish_title), style = MaterialTheme.typography.headlineSmall)
            if (waiting) Text(stringResource(R.string.finish_waiting), color = MaterialTheme.colorScheme.tertiary)
            Field(text, { text = it.take(2000) }, R.string.post_hint, capitalization = KeyboardCapitalization.Sentences, lines = 4)
            VisibilityPicker(visibility) { visibility = it }
            Button(
                onClick = { model.finish(true, text, visibility, onDone) },
                enabled = !model.busy && !waiting && workout.sets.isNotEmpty(),
                shape = MaterialTheme.shapes.medium,
                modifier = Modifier.fillMaxWidth().height(52.dp),
            ) { Text(stringResource(R.string.finish_share)) }
            OutlinedButton(
                onClick = { model.finish(false, "", visibility, onDone) },
                enabled = !model.busy && !waiting,
                shape = MaterialTheme.shapes.medium,
                modifier = Modifier.fillMaxWidth().height(52.dp),
            ) { Text(stringResource(R.string.finish_only)) }
            TextButton(onClick = { discarding = true }, enabled = !model.busy, modifier = Modifier.fillMaxWidth()) {
                Text(stringResource(R.string.finish_discard), color = MaterialTheme.colorScheme.error)
            }
        }
    }
    if (discarding) Confirm("${stringResource(R.string.finish_discard)}?", R.string.delete, { discarding = false }) { model.discard(onDone) }
}
