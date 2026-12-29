package app.swooll.android

import android.content.SharedPreferences
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import app.swooll.core.Account
import app.swooll.core.Http
import app.swooll.core.LiveEvent
import app.swooll.core.LiveSocket
import app.swooll.core.SessionGrant
import app.swooll.core.SwoollApi
import app.swooll.core.SwoollJson
import app.swooll.core.Workout
import app.swooll.core.decode
import app.swooll.core.int
import app.swooll.core.text
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient

class Session(private val prefs: SharedPreferences, private val vault: TokenVault, private val scope: CoroutineScope) {
    private val client = OkHttpClient.Builder().callTimeout(0, TimeUnit.SECONDS).writeTimeout(60, TimeUnit.SECONDS).build()
    private var foreground = false
    private var listening: Job? = null
    private val incoming = MutableSharedFlow<LiveEvent>(extraBufferCapacity = 128)

    @Volatile
    private var token: String? = vault.read()

    var account by mutableStateOf(
        prefs.getString(ACCOUNT, null)?.takeIf { token != null }
            ?.let { runCatching { SwoollJson.decodeFromString<Account>(it) }.getOrNull() },
    )
        private set
    var unread by mutableIntStateOf(0)
        private set
    var live by mutableStateOf(emptyList<Workout>())
        private set

    val events: SharedFlow<LiveEvent> = incoming
    val api = SwoollApi(
        Http(BuildConfig.API_URL, client, { token }, ::language) { rejected ->
            scope.launch { if (token == rejected) clear() }
        },
    )
    val socket = LiveSocket(BuildConfig.API_URL, client, scope, Dispatchers.Main.immediate, { token }, ::language) {
        scope.launch { runCatching { api.me() } }
    }

    init {
        if (account == null) token = null else listen()
    }

    fun open(grant: SessionGrant) {
        token = grant.token
        vault.write(grant.token)
        update(grant.user)
        listen()
        if (foreground) socket.start()
    }

    fun update(account: Account) {
        this.account = account
        prefs.edit { putString(ACCOUNT, SwoollJson.encodeToString(account)) }
    }

    suspend fun logout() {
        runCatching { api.logout() }
        clear()
    }

    fun clear() {
        listening?.cancel()
        socket.stop()
        token = null
        account = null
        live = emptyList()
        unread = 0
        prefs.edit { clear() }
    }

    fun resume() {
        foreground = true
        if (token != null) socket.start()
    }

    fun pause() {
        foreground = false
        socket.stop()
    }

    private fun listen() {
        listening?.cancel()
        listening = scope.launch {
            socket.topic("me").collect {
                apply(it)
                incoming.emit(it)
            }
        }
    }

    private fun apply(event: LiveEvent) {
        when (event) {
            is LiveEvent.Joined -> {
                update(event.state.decode("user"))
                unread = event.state.int("unread_notifications") ?: 0
                live = event.state.decode("live_workouts")
            }
            is LiveEvent.Received -> when (event.name) {
                "account.updated" -> update(event.payload.decode("user"))
                "notification.created" -> unread = event.payload.int("unread_count") ?: (unread + 1)
                "notifications.read" -> unread = 0
                "relations.updated" -> live = event.payload.decode("live_workouts")
                "workout.started" -> event.payload.decode<Workout>("workout").let { started ->
                    live = listOf(started) + live.filterNot { it.id == started.id || it.user.id == started.user.id }
                }
                "workout.finished" -> event.payload.decode<Workout>("workout").let { done -> live = live.filterNot { it.id == done.id } }
                "workout.deleted" -> live = live.filterNot { it.id == event.payload.text("id") }
            }
            else -> Unit
        }
    }

    private fun language(): String =
        Locale.getDefault().toLanguageTag()

    private companion object {
        const val ACCOUNT = "account"
    }
}
