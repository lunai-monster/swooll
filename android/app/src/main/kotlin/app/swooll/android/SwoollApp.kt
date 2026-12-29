package app.swooll.android

import android.app.Application
import android.content.Context
import android.content.SharedPreferences
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import app.swooll.core.Exercise
import app.swooll.core.Post
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableSharedFlow

open class SwoollApp : Application() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

    lateinit var session: Session
        private set
    lateinit var outbox: SetOutbox
        private set
    lateinit var uploader: Uploader
        private set

    protected open fun vault(prefs: SharedPreferences): TokenVault = KeystoreVault(prefs)

    val postEdits = MutableSharedFlow<Post>(extraBufferCapacity = 16)

    var exercises by mutableStateOf(emptyList<Exercise>())
        private set

    suspend fun loadExercises() {
        exercises = session.api.exercises()
    }

    override fun onCreate() {
        super.onCreate()
        val prefs = getSharedPreferences("session", Context.MODE_PRIVATE)
        session = Session(prefs, vault(prefs), scope)
        outbox = SetOutbox(getSharedPreferences("outbox", Context.MODE_PRIVATE), session.api, { session.account?.id }, scope)
        uploader = Uploader(this, session)
    }
}

val LocalApp = staticCompositionLocalOf<SwoollApp> { error("SwoollApp is not provided") }
