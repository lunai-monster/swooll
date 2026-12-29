package app.swooll.android

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewModelScope
import app.swooll.core.ApiException
import app.swooll.core.Checkin
import app.swooll.core.Gym
import app.swooll.core.LiveEvent
import app.swooll.core.decode
import app.swooll.core.int
import app.swooll.core.text
import java.text.Collator
import java.util.Locale
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class GymsModel(app: SwoollApp) : ScreenModel(app) {
    private var searching: Job? = null
    var query by mutableStateOf("")
        private set
    val gyms = pager<Gym>({ it.id }) { api.gyms(query.trim(), it) }

    fun search(text: String) {
        query = text
        searching?.cancel()
        searching = viewModelScope.launch {
            delay(300)
            gyms.refresh()
        }
    }
}

fun Gym.place(): String =
    listOfNotNull(city, region, Locale.Builder().setRegion(country).build().displayCountry).joinToString(", ")

@Composable
fun GymsScreen(nav: Navigator) {
    val model = model { GymsModel(it) }
    Screen(
        stringResource(R.string.tab_gyms),
        model,
        actions = { IconButton(onClick = { nav.open(NewGymKey) }) { Icon(Icons.Rounded.Add, stringResource(R.string.gym_add)) } },
    ) { padding ->
        PagedList(
            model.gyms,
            { it.id },
            padding = padding,
            header = { item(key = "search") { SearchField(model.query, model::search, R.string.gyms_search, Modifier.padding(16.dp, 8.dp)) } },
            empty = {
                Empty(R.string.gyms_none) { Button(onClick = { nav.open(NewGymKey) }) { Text(stringResource(R.string.gym_add)) } }
            },
        ) { gym ->
            ListItem(
                headlineContent = { Text(gym.name, fontWeight = FontWeight.SemiBold) },
                supportingContent = { Text(gym.place()) },
                trailingContent = {
                    if (gym.activeCount > 0) Text("${gym.activeCount}", style = Numbers.copy(fontSize = 20.sp), color = MaterialTheme.colorScheme.primary)
                },
                modifier = Modifier.clickable { nav.open(GymKey(gym.id, gym.name)) },
            )
        }
    }
}

class GymModel(app: SwoollApp, private val id: String) : ScreenModel(app) {
    var gym by mutableStateOf<Gym?>(null)
        private set
    var checkins by mutableStateOf(emptyList<Checkin>())
        private set
    val here: Boolean get() = checkins.any { it.user.id == session.account?.id }

    init {
        viewModelScope.launch {
            socket.topic("gym:$id").collect { event ->
                when (event) {
                    is LiveEvent.Joined -> {
                        gym = event.state.decode("gym")
                        checkins = event.state.decode("checkins")
                    }
                    is LiveEvent.Refused -> error = ApiException(0, event.error)
                    is LiveEvent.Received -> when (event.name) {
                        "gym.occupancy" -> gym = gym?.copy(activeCount = event.payload.int("active_count") ?: 0)
                        "checkin.created" -> event.payload.decode<Checkin>("checkin").let { new ->
                            checkins = listOf(new) + checkins.filterNot { it.user.id == new.user.id }
                        }
                        "checkin.ended" -> checkins = checkins.filterNot { it.id == event.payload.text("id") }
                    }
                    is LiveEvent.Closed -> Unit
                }
            }
        }
    }

    fun checkIn(visibility: String) = act { api.checkIn(id, visibility) }
    fun checkOut() = act { api.checkOut() }
}

@Composable
fun GymScreen(id: String, name: String, nav: Navigator) {
    val model = model(id) { GymModel(it, id) }
    var visibility by rememberSaveable { mutableStateOf("followers") }
    Screen(name, model, onBack = nav::back) { padding ->
        val gym = model.gym
        if (gym == null) {
            Loading(Modifier.padding(padding))
            return@Screen
        }
        LazyColumn(Modifier.padding(padding).fillMaxSize()) {
            item(key = "info") {
                Column(Modifier.padding(16.dp), Arrangement.spacedBy(14.dp)) {
                    Text(gym.place(), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(pluralStringResource(R.plurals.gym_people, gym.activeCount, gym.activeCount), style = MaterialTheme.typography.headlineSmall)
                    if (model.here) {
                        OutlinedButton({ model.checkOut() }, Modifier.fillMaxWidth().height(52.dp), !model.busy, MaterialTheme.shapes.medium) {
                            Text(stringResource(R.string.gym_checkout))
                        }
                    } else {
                        VisibilityPicker(visibility) { visibility = it }
                        Button({ model.checkIn(visibility) }, Modifier.fillMaxWidth().height(52.dp), !model.busy, MaterialTheme.shapes.medium) {
                            Text(stringResource(R.string.gym_checkin))
                        }
                    }
                }
                Section(stringResource(R.string.gym_now))
                Text(
                    stringResource(R.string.gym_hidden),
                    Modifier.padding(horizontal = 16.dp),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            items(model.checkins, key = { it.id }) {
                PersonRow(it.user.name, it.user.username, it.user.avatarUrl, { nav.open(ProfileKey(it.user.username)) }) { Text(ago(it.createdAt)) }
            }
            if (model.checkins.isEmpty()) item { Empty(R.string.gym_nobody) }
        }
    }
}

class NewGymModel(app: SwoollApp) : ScreenModel(app) {
    fun create(name: String, city: String, region: String, country: String, done: (Gym) -> Unit) =
        act { done(api.createGym(name.trim(), city.trim(), region.trim(), country)) }
}

@Composable
fun NewGymScreen(nav: Navigator) {
    val model = model { NewGymModel(it) }
    var name by rememberSaveable { mutableStateOf("") }
    var city by rememberSaveable { mutableStateOf("") }
    var region by rememberSaveable { mutableStateOf("") }
    var country by rememberSaveable { mutableStateOf(Locale.getDefault().country) }
    var picking by rememberSaveable { mutableStateOf(false) }
    val countries = remember {
        Locale.getISOCountries().map { it to Locale.Builder().setRegion(it).build().displayCountry }
            .sortedWith(compareBy(Collator.getInstance()) { it.second })
    }
    Screen(stringResource(R.string.gym_add), model, onBack = nav::back) { padding ->
        Column(
            Modifier.padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp),
            Arrangement.spacedBy(12.dp),
        ) {
            Field(name, { name = it }, R.string.gym_name, capitalization = KeyboardCapitalization.Words)
            Field(city, { city = it }, R.string.gym_city, capitalization = KeyboardCapitalization.Words)
            Field(region, { region = it }, R.string.gym_region, capitalization = KeyboardCapitalization.Words)
            OutlinedButton(onClick = { picking = true }, shape = MaterialTheme.shapes.medium, modifier = Modifier.fillMaxWidth().height(52.dp)) {
                val chosen = countries.firstOrNull { it.first == country }?.second
                Text(if (chosen == null) stringResource(R.string.gym_country) else "${stringResource(R.string.gym_country)}: $chosen")
            }
            Button(
                onClick = { model.create(name, city, region, country) { nav.replace(GymKey(it.id, it.name)) } },
                enabled = name.isNotBlank() && city.isNotBlank() && country.isNotBlank() && !model.busy,
                shape = MaterialTheme.shapes.medium,
                modifier = Modifier.fillMaxWidth().height(52.dp),
            ) { Text(stringResource(R.string.save)) }
        }
    }
    if (picking) {
        PickerSheet(countries, R.string.gym_country, R.string.gyms_none, { picking = false }) {
            country = it
            picking = false
        }
    }
}
