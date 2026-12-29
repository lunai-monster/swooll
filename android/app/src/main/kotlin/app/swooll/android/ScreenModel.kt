package app.swooll.android

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import app.swooll.core.ApiException
import app.swooll.core.LiveEvent
import app.swooll.core.Page
import java.io.IOException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.filterIsInstance
import kotlinx.coroutines.launch

abstract class ScreenModel(protected val app: SwoollApp) : ViewModel() {
    protected val session = app.session
    protected val api = app.session.api
    protected val socket = app.session.socket

    var busy by mutableStateOf(false)
        private set
    var error by mutableStateOf<Throwable?>(null)

    var notice by mutableStateOf<Int?>(null)

    fun report(kind: String, id: String, reason: String) {
        quietly {
            api.report(kind, id, reason)
            notice = R.string.report_done
        }
    }

    protected fun act(block: suspend () -> Unit): Job? {
        if (busy) return null
        busy = true
        error = null
        return quietly {
            try {
                block()
            } finally {
                busy = false
            }
        }
    }

    protected fun quietly(block: suspend () -> Unit): Job = viewModelScope.launch {
        try {
            block()
        } catch (cancelled: CancellationException) {
            throw cancelled
        } catch (failure: Exception) {
            error = failure
        }
    }

    protected fun onEvents(block: suspend (LiveEvent.Received) -> Unit) {
        viewModelScope.launch { session.events.filterIsInstance<LiveEvent.Received>().collect(block) }
    }

    protected fun onReconnect(block: suspend () -> Unit) {
        viewModelScope.launch {
            session.events.filterIsInstance<LiveEvent.Joined>().collect { quietly(block) }
        }
    }

    protected fun <T> pager(id: (T) -> String, load: suspend (String?) -> Page<T>) = Pager(id, load)
}

@Composable
inline fun <reified T : ViewModel> model(key: String? = null, crossinline create: (SwoollApp) -> T): T {
    val app = LocalApp.current
    return viewModel(key = key, factory = viewModelFactory { initializer { create(app) } })
}

class Pager<T>(private val id: (T) -> String, private val load: suspend (String?) -> Page<T>) {
    private var cursor: String? = null
    private var generation = 0

    var items by mutableStateOf(emptyList<T>())
        private set
    var loading by mutableStateOf(false)
        private set
    var loaded by mutableStateOf(false)
        private set
    var error by mutableStateOf<Throwable?>(null)
        private set
    val hasMore: Boolean get() = cursor != null

    suspend fun refresh() = fetch(null)

    suspend fun more() {
        if (!loading && cursor != null) fetch(cursor)
    }

    fun update(key: String, change: (T) -> T) {
        items = items.map { if (id(it) == key) change(it) else it }
    }

    fun remove(key: String) {
        items = items.filterNot { id(it) == key }
    }

    fun prepend(item: T) {
        items = listOf(item) + items.filterNot { id(it) == id(item) }
    }

    fun append(item: T) {
        if (items.none { id(it) == id(item) }) items = items + item
    }

    private suspend fun fetch(from: String?) {
        val mine = ++generation
        loading = true
        error = null
        try {
            val page = load(from)
            if (mine != generation) return
            items = if (from == null) page.data else items + page.data.filterNot { new -> items.any { id(it) == id(new) } }
            cursor = page.meta.nextCursor
            loaded = true
        } catch (cancelled: CancellationException) {
            throw cancelled
        } catch (failure: Exception) {
            if (mine == generation) error = failure
        } finally {
            if (mine == generation) loading = false
        }
    }
}

fun Throwable.describe(context: Context): String = when (this) {
    is ApiException -> error.fields.values.firstOrNull()?.firstOrNull()?.let { "${error.message} ${it.message}" } ?: error.message
    is ProcessingFailed -> context.getString(R.string.error_media)
    is IOException -> context.getString(R.string.error_network)
    else -> context.getString(R.string.error_unknown)
}
