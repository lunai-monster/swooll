package app.swooll.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.rounded.FitnessCenter
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import kotlinx.coroutines.delay
import kotlinx.serialization.Serializable

@Serializable data object FeedKey : NavKey
@Serializable data object GymsKey : NavKey
@Serializable data object TrainKey : NavKey
@Serializable data object ChatsKey : NavKey
@Serializable data object MeKey : NavKey
@Serializable data object ComposeKey : NavKey
@Serializable data object PeopleKey : NavKey
@Serializable data object NewChatKey : NavKey
@Serializable data object NewGymKey : NavKey
@Serializable data object NotificationsKey : NavKey
@Serializable data object SettingsKey : NavKey
@Serializable data object BlockedKey : NavKey
@Serializable data object EmailKey : NavKey
@Serializable data class PostKey(val id: String) : NavKey
@Serializable data class WorkoutKey(val id: String) : NavKey
@Serializable data class GymKey(val id: String, val name: String) : NavKey
@Serializable data class ChatKey(val id: String, val title: String) : NavKey
@Serializable data class ProfileKey(val username: String) : NavKey

class Navigator(private val stack: NavBackStack<NavKey>) {
    fun open(key: NavKey) {
        if (stack.lastOrNull() != key) stack.add(key)
    }

    fun back() {
        if (stack.size > 1) stack.removeAt(stack.lastIndex)
    }

    fun replace(key: NavKey) {
        back()
        open(key)
    }

    fun tab(key: NavKey) {
        while (stack.size > 1) stack.removeAt(stack.lastIndex)
        open(key)
    }
}

private data class TabItem(val key: NavKey, val icon: ImageVector, val label: Int)

private val Tabs = listOf(
    TabItem(FeedKey, Icons.Rounded.Home, R.string.tab_feed),
    TabItem(GymsKey, Icons.Rounded.Place, R.string.tab_gyms),
    TabItem(TrainKey, Icons.Rounded.FitnessCenter, R.string.tab_train),
    TabItem(ChatsKey, Icons.AutoMirrored.Rounded.Chat, R.string.tab_chat),
    TabItem(MeKey, Icons.Rounded.Person, R.string.tab_me),
)

class MainActivity : ComponentActivity() {
    private val app get() = application as SwoollApp

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            CompositionLocalProvider(LocalApp provides app) {
                SwoollTheme {
                    val account = app.session.account
                    if (account == null) AuthScreen() else key(account.id) { Main() }
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        app.session.resume()
        app.outbox.flush()
    }

    override fun onStop() {
        super.onStop()
        if (!isChangingConfigurations) app.session.pause()
    }
}

@Composable
private fun Main() {
    val stack = rememberNavBackStack(FeedKey)
    val nav = remember(stack) { Navigator(stack) }
    val app = LocalApp.current
    val current = stack.lastOrNull()
    Scaffold(
        contentWindowInsets = WindowInsets(0),
        bottomBar = {
            if (Tabs.any { it.key == current }) {
                NavigationBar {
                    Tabs.forEach { tab ->
                        NavigationBarItem(
                            selected = tab.key == current,
                            onClick = { nav.tab(tab.key) },
                            icon = { Icon(tab.icon, null) },
                            label = { Text(stringResource(tab.label), maxLines = 1) },
                        )
                    }
                }
            }
        },
    ) { padding ->
        Column(Modifier.padding(padding).consumeWindowInsets(padding).fillMaxSize()) {
            Box(Modifier.weight(1f)) {
                NavDisplay(
                    backStack = stack,
                    onBack = nav::back,
                    entryDecorators = listOf(rememberSaveableStateHolderNavEntryDecorator(), rememberViewModelStoreNavEntryDecorator()),
                    entryProvider = entryProvider {
                        entry<FeedKey> { FeedScreen(nav) }
                        entry<GymsKey> { GymsScreen(nav) }
                        entry<TrainKey> { TrainScreen(nav) }
                        entry<ChatsKey> { ChatsScreen(nav) }
                        entry<MeKey> { app.session.account?.let { ProfileScreen(it.username, nav, root = true) } }
                        entry<ComposeKey> { ComposeScreen(nav) }
                        entry<PeopleKey> { PeopleScreen(nav) }
                        entry<NewChatKey> { NewChatScreen(nav) }
                        entry<NewGymKey> { NewGymScreen(nav) }
                        entry<NotificationsKey> { NotificationsScreen(nav) }
                        entry<SettingsKey> { SettingsScreen(nav) }
                        entry<BlockedKey> { BlockedScreen(nav) }
                        entry<EmailKey> { EmailScreen(nav) }
                        entry<PostKey> { PostScreen(it.id, nav) }
                        entry<WorkoutKey> { WorkoutScreen(it.id, nav) }
                        entry<GymKey> { GymScreen(it.id, it.name, nav) }
                        entry<ChatKey> { ChatScreen(it.id, it.title, nav) }
                        entry<ProfileKey> { ProfileScreen(it.username, nav) }
                    },
                )
            }
            OfflineNotice(app)
        }
    }
}

@Composable
private fun OfflineNotice(app: SwoollApp) {
    val connected by app.session.socket.connected.collectAsState()
    var visible by remember { mutableStateOf(false) }
    LaunchedEffect(connected) {
        visible = false
        if (!connected) {
            delay(2_500)
            visible = true
        }
    }
    if (visible) {
        Text(
            stringResource(R.string.offline),
            Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.tertiaryContainer).padding(8.dp),
            color = MaterialTheme.colorScheme.onTertiaryContainer,
            style = MaterialTheme.typography.labelLarge,
            textAlign = TextAlign.Center,
        )
    }
}
