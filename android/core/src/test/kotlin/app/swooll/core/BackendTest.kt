package app.swooll.core

import java.util.UUID
import java.util.concurrent.Executors
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.async
import kotlinx.coroutines.cancel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import okhttp3.OkHttpClient
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable

@EnabledIfEnvironmentVariable(named = "SWOOLL_API", matches = "http.+")
class BackendTest {
    private val url = System.getenv("SWOOLL_API").orEmpty()
    private val password = "test-password"

    private inner class Device(val name: String, language: String) {
        var token: String? = null
        var unauthorized = false
        val dispatcher = Executors.newSingleThreadExecutor().asCoroutineDispatcher()
        val scope = CoroutineScope(SupervisorJob() + dispatcher)
        val client = OkHttpClient()
        val api = SwoollApi(Http(url, client, { token }, { language }, { unauthorized = true }))
        val socket = LiveSocket(url, client, scope, dispatcher, { token }, { language }, {})
        val username = name + UUID.randomUUID().toString().take(8).replace("-", "")

        suspend fun register() {
            token = api.register(username, name, "$username@example.com", password, "metric", "1995-03-15").token
            socket.start()
        }

        fun listen(topic: String): Channel<LiveEvent> {
            val events = Channel<LiveEvent>(Channel.UNLIMITED)
            scope.launch { socket.topic(topic).collect { events.send(it) } }
            return events
        }

        suspend fun close() {
            token = api.login(username, password).token
            api.deleteAccount(password)
            socket.stop()
            scope.cancel()
            dispatcher.close()
        }
    }

    private suspend inline fun <reified T : LiveEvent> Channel<LiveEvent>.next(crossinline test: (T) -> Boolean = { true }): T =
        withTimeout(5_000) {
            var found: T? = null
            while (found == null) found = (receive() as? T)?.takeIf(test)
            found
        }

    private fun devices(block: suspend (Device, Device) -> Unit) = runBlocking {
        val ana = Device("ana", "en")
        val bia = Device("bia", "pt-BR")
        try {
            ana.register()
            bia.register()
            block(ana, bia)
        } finally {
            ana.close()
            bia.close()
        }
    }

    @Test
    fun `a follower watches a workout live in their language`() = devices { ana, bia ->
        bia.api.setFollowing(ana.username, true)
        val feed = bia.listen("me").also { it.next<LiveEvent.Joined>() }
        val workout = ana.api.startWorkout("Push", "followers")
        feed.next<LiveEvent.Received> { it.name == "workout.started" }

        val live = bia.listen("workout:${workout.id}")
        assertEquals("Push", live.next<LiveEvent.Joined>().state.decode<Workout>("workout").title)
        val bench = ana.api.exercises().first { it.slug == "bench-press" }
        ana.api.addSet(workout.id, bench.id, 100.0, WeightUnit.Kg, 5, UUID.randomUUID().toString())
        val set = live.next<LiveEvent.Received> { it.name == "set.added" }.payload.decode<WorkoutSet>("set")
        assertEquals("Supino reto", set.exercise.name)
        assertEquals("Bench press", bench.name)

        val error = assertFailsWith<ApiException> { bia.socket.push("workout:${workout.id}", "rest", body("seconds" to 30)) }
        assertEquals("forbidden", error.code)
        bia.socket.push("workout:${workout.id}", "cheer", body("emoji" to "🔥"))
        live.next<LiveEvent.Received> { it.name == "workout.cheer" }

        val finished = ana.api.finishWorkout(workout.id)
        val post = ana.api.createPost("", "public", emptyList(), finished.id)
        assertEquals(post.id, bia.api.feed(null).data.single().id)
        assertTrue(bia.api.setRespect(post.id, true).respectedByMe)
    }

    @Test
    fun `topics rejoin with fresh state after the connection drops`() = devices { ana, _ ->
        val me = ana.listen("me").also { it.next<LiveEvent.Joined>() }
        ana.socket.stop()
        ana.socket.connected.first { !it }
        ana.socket.start()
        me.next<LiveEvent.Joined>()
        val workout = ana.api.startWorkout("Legs", "private")
        me.next<LiveEvent.Received> { it.name == "workout.started" }
        ana.api.deleteWorkout(workout.id)
    }

    @Test
    fun `the export arrives with everything`() = devices { ana, _ ->
        val me = ana.listen("me").also { it.next<LiveEvent.Joined>() }
        ana.api.startWorkout("Legs", "private")
        ana.api.requestExport(password)
        me.next<LiveEvent.Received> { it.name == "export.ready" }
        val file = java.net.URI(ana.api.export().url!!).toURL().readText()
        assertTrue(ana.username in file && "Legs" in file)
    }

    @Test
    fun `two screens may share a topic`() = devices { ana, _ ->
        val first = ana.listen("me").also { it.next<LiveEvent.Joined>() }
        val job = ana.scope.async { ana.socket.topic("me").first { it is LiveEvent.Joined } }
        job.await()
        ana.api.startWorkout("Pull", "private")
        first.next<LiveEvent.Received> { it.name == "workout.started" }
    }

    @Test
    fun `errors carry translated messages and expired sessions are noticed`() = devices { ana, bia ->
        val error = assertFailsWith<ApiException> { bia.api.createPost("", "public", emptyList(), null) }
        assertEquals("é obrigatório", error.field("body"))
        val private = bia.listen("workout:nope").next<LiveEvent.Refused>()
        assertEquals("not_found", private.error.code)
        ana.api.logout()
        assertFailsWith<ApiException> { ana.api.me() }
        assertTrue(ana.unauthorized)
    }
}
