package app.swooll.core

import java.io.IOException
import java.util.Base64
import kotlin.math.min
import kotlin.random.Random
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.channels.SendChannel
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.buffer
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener

sealed interface LiveEvent {
    data class Joined(val state: JsonObject) : LiveEvent
    data class Received(val name: String, val payload: JsonObject) : LiveEvent
    data class Refused(val error: ErrorBody) : LiveEvent
    data object Closed : LiveEvent
}

class LiveSocket(
    baseUrl: String,
    private val client: OkHttpClient,
    private val scope: CoroutineScope,
    private val dispatcher: CoroutineDispatcher,
    private val token: () -> String?,
    private val language: () -> String,
    private val onRefused: () -> Unit,
) {
    private class Topic(val name: String, val params: () -> JsonObject) {
        val listeners = mutableListOf<SendChannel<LiveEvent>>()
        var joinRef: String? = null
        var joined = false
    }

    private val url = "${baseUrl.trimEnd('/')}/socket/websocket?vsn=2.0.0&locale="
    private val topics = mutableMapOf<String, Topic>()
    private val replies = mutableMapOf<String, CompletableDeferred<JsonObject>>()
    private val connection = MutableStateFlow(false)
    private var socket: WebSocket? = null
    private var active = false
    private var open = false
    private var ref = 0
    private var attempts = 0
    private var heartbeatRef: String? = null
    private var heartbeat: Job? = null
    private var retry: Job? = null

    val connected: StateFlow<Boolean> = connection

    fun start() = run {
        active = true
        connect()
    }

    fun stop() = run {
        active = false
        retry?.cancel()
        drop()
    }

    fun topic(name: String, params: () -> JsonObject = { JsonObject(emptyMap()) }): Flow<LiveEvent> = callbackFlow {
        val listener = channel
        withContext(dispatcher) {
            val topic = topics.getOrPut(name) { Topic(name, params) }
            topic.listeners += listener
            join(topic)
        }
        awaitClose { run { leave(name, listener) } }
    }.buffer(Channel.UNLIMITED)

    suspend fun push(topic: String, event: String, payload: JsonObject = JsonObject(emptyMap())): JsonObject {
        val reply = CompletableDeferred<JsonObject>()
        val sent = withContext(dispatcher) {
            val target = topics[topic]
            if (!open || target?.joined != true) throw IOException("Not connected")
            nextRef().also {
                replies[it] = reply
                transmit(target.joinRef, it, topic, event, payload)
            }
        }
        try {
            return withTimeout(REPLY_TIMEOUT) { reply.await() }
        } finally {
            run { replies.remove(sent) }
        }
    }

    fun signal(topic: String, event: String, payload: JsonObject = JsonObject(emptyMap())) = run {
        val target = topics[topic]
        if (open && target?.joined == true) transmit(target.joinRef, nextRef(), topic, event, payload)
    }

    private fun run(block: () -> Unit) {
        scope.launch(dispatcher) { block() }
    }

    private fun connect() {
        val token = token()
        if (!active || socket != null || token == null) return
        val encoded = Base64.getEncoder().withoutPadding().encodeToString(token.toByteArray())
        val request = Request.Builder().url(url + language())
            .header("Sec-WebSocket-Protocol", "phoenix, base64url.bearer.phx.$encoded")
            .build()
        socket = client.newWebSocket(request, Listener())
    }

    private fun drop() {
        heartbeat?.cancel()
        heartbeatRef = null
        open = false
        connection.value = false
        socket?.cancel()
        socket = null
        topics.values.forEach { it.joined = false; it.joinRef = null }
        replies.values.forEach { it.completeExceptionally(IOException("Connection lost")) }
        replies.clear()
    }

    private fun reconnect() {
        drop()
        if (!active) return
        val base = min(30_000L, 500L shl min(attempts++, 6))
        retry?.cancel()
        retry = scope.launch(dispatcher) {
            delay(base / 2 + Random.nextLong(base / 2 + 1))
            connect()
        }
    }

    private fun join(topic: Topic) {
        if (!open) return
        val ref = nextRef()
        topic.joinRef = ref
        topic.joined = false
        transmit(ref, ref, topic.name, "phx_join", topic.params())
    }

    private fun leave(name: String, listener: SendChannel<LiveEvent>) {
        val topic = topics[name] ?: return
        topic.listeners -= listener
        if (topic.listeners.isNotEmpty()) return
        topics -= name
        if (open && topic.joinRef != null) {
            transmit(topic.joinRef, nextRef(), name, "phx_leave", JsonObject(emptyMap()))
        }
    }

    private fun nextRef() = (++ref).toString()

    private fun transmit(joinRef: String?, ref: String, topic: String, event: String, payload: JsonObject) {
        val frame = JsonArray(
            listOf(
                joinRef?.let(::JsonPrimitive) ?: JsonNull,
                JsonPrimitive(ref),
                JsonPrimitive(topic),
                JsonPrimitive(event),
                payload,
            ),
        )
        socket?.send(frame.toString())
    }

    private fun opened() {
        open = true
        attempts = 0
        connection.value = true
        topics.values.forEach(::join)
        heartbeat = scope.launch(dispatcher) {
            while (true) {
                delay(HEARTBEAT)
                if (heartbeatRef != null) {
                    reconnect()
                    break
                }
                heartbeatRef = nextRef().also { transmit(null, it, "phoenix", "heartbeat", JsonObject(emptyMap())) }
            }
        }
    }

    private fun received(text: String) {
        val frame = SwoollJson.parseToJsonElement(text).jsonArray
        val joinRef = frame[0].jsonPrimitive.contentOrNull
        val ref = frame[1].jsonPrimitive.contentOrNull
        val name = frame[2].jsonPrimitive.content
        val event = frame[3].jsonPrimitive.content
        val payload = frame[4].jsonObject

        if (ref != null && ref == heartbeatRef) {
            heartbeatRef = null
            return
        }
        val topic = topics[name] ?: return
        if (joinRef != null && joinRef != topic.joinRef) return

        when (event) {
            "phx_reply" -> replied(topic, ref, payload)
            "phx_error" -> {
                topic.joined = false
                topic.joinRef = null
                scope.launch(dispatcher) {
                    delay(1_000)
                    if (topics[name] === topic && topic.joinRef == null) join(topic)
                }
            }
            "phx_close" -> {
                topic.joined = false
                emit(topic, LiveEvent.Closed)
            }
            else -> emit(topic, LiveEvent.Received(event, payload))
        }
    }

    private fun replied(topic: Topic, ref: String?, payload: JsonObject) {
        val ok = payload["status"]?.jsonPrimitive?.content == "ok"
        val response = payload["response"] as? JsonObject ?: JsonObject(emptyMap())
        if (ref == topic.joinRef) {
            topic.joined = ok
            emit(topic, if (ok) LiveEvent.Joined(response) else LiveEvent.Refused(errorOf(response)))
            return
        }
        val reply = replies.remove(ref) ?: return
        if (ok) reply.complete(response) else reply.completeExceptionally(ApiException(0, errorOf(response)))
    }

    private fun emit(topic: Topic, event: LiveEvent) = topic.listeners.toList().forEach { it.trySend(event) }

    private fun errorOf(response: JsonObject): ErrorBody =
        response["error"]?.let { runCatching { SwoollJson.decodeFromJsonElement<ErrorBody>(it) }.getOrNull() }
            ?: ErrorBody("internal_error", "")

    private inner class Listener : WebSocketListener() {
        override fun onOpen(webSocket: WebSocket, response: Response) = current(webSocket) { opened() }
        override fun onMessage(webSocket: WebSocket, text: String) = current(webSocket) { received(text) }
        override fun onClosing(webSocket: WebSocket, code: Int, reason: String) = current(webSocket) {
            reconnect()
            onRefused()
        }

        override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) = current(webSocket) {
            reconnect()
            if (response?.code == 403) onRefused()
        }

        private fun current(webSocket: WebSocket, block: () -> Unit) = run {
            if (webSocket === socket) block()
        }
    }

    private companion object {
        const val HEARTBEAT = 25_000L
        const val REPLY_TIMEOUT = 10_000L
    }
}

inline fun <reified T> JsonObject.decode(name: String): T = SwoollJson.decodeFromJsonElement(getValue(name))

fun JsonObject.text(name: String): String? = (this[name] as? JsonPrimitive)?.contentOrNull
fun JsonObject.int(name: String): Int? = text(name)?.toIntOrNull()
