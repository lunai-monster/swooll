package app.swooll.android

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp

class TrainModel(app: SwoollApp) : ScreenModel(app) {
    fun start(title: String, visibility: String, open: (String) -> Unit) = act { open(api.startWorkout(title, visibility).id) }
}

@Composable
fun TrainScreen(nav: Navigator) {
    val model = model { TrainModel(it) }
    val session = LocalApp.current.session
    val account = session.account ?: return
    val mine = session.live.firstOrNull { it.user.id == account.id }
    val others = session.live.filterNot { it.user.id == account.id }
    var title by rememberSaveable { mutableStateOf("") }
    var visibility by rememberSaveable { mutableStateOf("followers") }
    val fallback = stringResource(R.string.train_default)
    Screen(stringResource(R.string.tab_train), model) { padding ->
        Column(Modifier.padding(padding).verticalScroll(rememberScrollState())) {
            Column(Modifier.padding(16.dp), Arrangement.spacedBy(16.dp)) {
                if (mine != null) {
                    WorkoutSummary(mine, account.unit) { nav.open(WorkoutKey(mine.id)) }
                } else {
                    Text(stringResource(R.string.train_title), style = MaterialTheme.typography.headlineMedium)
                    Field(title, { title = it.take(80) }, R.string.train_name, capitalization = KeyboardCapitalization.Sentences)
                    VisibilityPicker(visibility) { visibility = it }
                    Text(
                        stringResource(R.string.train_start_note),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Button(
                        onClick = { model.start(title.trim().ifEmpty { fallback }, visibility) { title = ""; nav.open(WorkoutKey(it)) } },
                        enabled = !model.busy,
                        shape = MaterialTheme.shapes.medium,
                        modifier = Modifier.fillMaxWidth().height(56.dp),
                    ) { Text(stringResource(R.string.train_start), style = MaterialTheme.typography.titleMedium) }
                }
            }
            if (others.isNotEmpty()) LiveStrip(others, nav)
        }
    }
}
