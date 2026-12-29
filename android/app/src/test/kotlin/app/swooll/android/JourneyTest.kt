package app.swooll.android

import android.content.SharedPreferences
import android.os.Looper
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isDialog
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import app.swooll.core.Http
import app.swooll.core.SwoollApi
import app.swooll.core.SwoollJson
import app.swooll.core.WeightUnit
import app.swooll.core.text
import com.github.takahirom.roborazzi.captureRoboImage
import java.net.URI
import java.util.UUID
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import okhttp3.OkHttpClient
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.time.Duration

class TestApp : SwoollApp() {
    override fun vault(prefs: SharedPreferences) = object : TokenVault {
        private var token: String? = null
        override fun read() = token
        override fun write(token: String) {
            this.token = token
        }
    }
}

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(application = TestApp::class, sdk = [36], qualifiers = "pt-rBR-w393dp-h852dp-night-xxhdpi")
class JourneyTest {
    @get:Rule
    val rule = createAndroidComposeRule<MainActivity>()

    private val url = System.getenv("SWOOLL_API").orEmpty()
    private val suffix = UUID.randomUUID().toString().take(6)
    private var token: String? = null
    private val bia = SwoollApi(Http(url, OkHttpClient(), { token }, { "en" }, {}))
    private var shots = 0

    @Before
    fun needsBackend() = assumeTrue(url.isNotEmpty())

    private fun until(what: String, check: () -> Boolean) {
        val deadline = System.currentTimeMillis() + 10_000
        while (true) {
            shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(50))
            rule.mainClock.advanceTimeBy(50)
            if (runCatching(check).getOrDefault(false)) return
            if (System.currentTimeMillis() > deadline) {
                shot("falha")
                error("Timed out waiting for $what")
            }
            Thread.sleep(20)
        }
    }

    private fun see(text: String) = until(text) { rule.onAllNodesWithText(text, substring = true).fetchSemanticsNodes().isNotEmpty() }

    private fun tap(text: String) {
        see(text)
        rule.onAllNodesWithText(text, substring = true).onFirst().performClick()
    }

    private fun scrollTo(text: String) {
        rule.onAllNodesWithText(text, substring = true).onFirst().performScrollTo()
    }

    private fun press(description: String) {
        until(description) { rule.onAllNodesWithContentDescription(description).fetchSemanticsNodes().isNotEmpty() }
        rule.onAllNodesWithContentDescription(description).onFirst().performClick()
    }

    private fun type(label: String, value: String) {
        see(label)
        rule.onAllNodes(hasSetTextAction() and hasText(label, substring = true)).onFirst().performTextInput(value)
    }

    private fun shot(name: String) {
        rule.onRoot().captureRoboImage("build/shots/${(++shots).toString().padStart(2, '0')}-$name.png")
    }

    private fun code(email: String): String {
        repeat(100) {
            val mails = SwoollJson.parseToJsonElement(URI("$url/dev/mailbox/json").toURL().readText())
            val mine = mails.jsonObject.getValue("data").jsonArray.firstOrNull { email in it.jsonObject["to"].toString() }
            val found = mine?.jsonObject?.text("text_body")?.let { Regex("(?m)^\\d{6}$").find(it) }
            if (found != null) return found.value
            Thread.sleep(50)
        }
        error("No mail for $email")
    }

    @Test
    fun `a new member trains, follows, checks in and chats`() {
        val biaName = "bia$suffix"
        val workout = runBlocking {
            token = bia.register(biaName, "Bia Souza", "$biaName@example.com", "test-password", "metric", "1995-03-15").token
            bia.confirmEmail(code("$biaName@example.com"))
            bia.createGym("Ferro $suffix", "Porto Alegre", "RS", "BR")
            val live = bia.startWorkout("Peito pesado", "public")
            bia.addSet(live.id, bia.exercises().first { it.slug == "bench-press" }.id, 60.0, WeightUnit.Kg, 8, UUID.randomUUID().toString())
            live
        }
        val app = rule.activity.application as SwoollApp
        try {
            see("Entrar")
            shot("login")
            tap("Sou novo por aqui")
            type("Nome de usuário", "ana$suffix")
            rule.onAllNodes(hasSetTextAction() and hasText("Nome")).onFirst().performTextInput("Ana Lima")
            type("E-mail", "ana$suffix@example.com")
            type("Senha", "test-password")
            tap("Data de nascimento")
            until("date field") { rule.onAllNodes(hasSetTextAction() and hasText("Data", substring = true) and hasAnyAncestor(isDialog())).fetchSemanticsNodes().isNotEmpty() }
            rule.onAllNodes(hasSetTextAction() and hasAnyAncestor(isDialog())).onFirst().performTextInput("15031995")
            tap("OK")
            see("1995")
            scrollTo("aceito os termos")
            tap("aceito os termos")
            shot("cadastro")
            scrollTo("Criar conta")
            tap("Criar conta")
            see("Siga pessoas")
            shot("inicio")

            tap("Confirme seu e-mail")
            type("Código de 6 dígitos", code("ana$suffix@example.com"))
            tap("Confirmar")
            see("Siga pessoas")

            tap("Encontrar pessoas")
            type("Buscar pessoas", biaName)
            tap("@$biaName")
            tap("Seguir")
            see("Deixar de seguir")
            shot("perfil")
            press("Voltar")
            press("Voltar")

            see("Treinando agora")
            tap("Bia Souza")
            see("Supino reto")
            press("Torcer com 🔥")
            see("🔥 Ana Lima")
            runBlocking { bia.addSet(workout.id, app.exercises.first { it.slug == "bench-press" }.id, 80.0, WeightUnit.Kg, 5, UUID.randomUUID().toString()) }
            see("80 kg × 5")
            shot("ao-vivo")
            press("Voltar")

            tap("Treinar")
            see("Pronto para treinar?")
            shot("treinar")
            tap("Começar treino")
            tap("Escolher exercício")
            type("Escolher exercício", "supino r")
            tap("Supino reto")
            press("Descanso 90s")
            see("01:")
            repeat(16) { press("Aumentar Peso (kg)") }
            see("De cada lado: 20")
            tap("Registrar série")
            see("60 kg × 8")
            shot("treino")
            tap("Finalizar")
            type("Como foi o treino?", "Primeiro treino por aqui.")
            shot("finalizar")
            tap("Finalizar e publicar")
            see("Pronto para treinar?")
            tap("Início")
            see("Primeiro treino por aqui.")
            tap("Respeito 0")
            see("Respeito 1")
            shot("feed")

            tap("Academias")
            type("Busque por academia", "Ferro $suffix")
            tap("Porto Alegre")
            tap("Estou aqui")
            see("1 pessoa aqui agora")
            shot("academia")
            press("Voltar")

            tap("Conversas")
            tap("Nova conversa")
            type("Buscar pessoas", biaName)
            tap("@$biaName")
            tap("Iniciar conversa")
            type("Mensagem", "Bora treinar amanhã?")
            press("Enviar")
            until("message") { runBlocking { bia.conversations(null).data.single().lastMessage?.body == "Bora treinar amanhã?" } }
            runBlocking {
                val chat = bia.conversations(null).data.single()
                bia.sendMessage(chat.id, "Fechado, às 7!", UUID.randomUUID().toString())
                bia.markRead(chat.id, chat.lastMessage!!.id)
            }
            see("Fechado, às 7!")
            see("Lida")
            shot("conversa")
            press("Voltar")

            tap("Você")
            see("Recordes")
            shot("meu-perfil")
            press("Configurações")
            see("Unidade de peso")
            shot("configuracoes")
        } finally {
            runBlocking {
                app.session.api.runCatching { deleteAccount("test-password") }
                bia.deleteAccount("test-password")
            }
        }
    }
}
