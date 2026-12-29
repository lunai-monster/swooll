package app.swooll.android

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material3.Badge
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.viewModelScope
import app.swooll.core.ApiException
import app.swooll.core.Conversation
import app.swooll.core.LiveEvent
import app.swooll.core.Media
import app.swooll.core.Message
import app.swooll.core.User
import app.swooll.core.body
import app.swooll.core.decode
import app.swooll.core.text
import java.util.UUID
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject

class ChatsModel(app: SwoollApp) : ScreenModel(app) {
    val chats = pager<Conversation>({ it.id }) { api.conversations(it) }

    init {
        onEvents { event ->
            when (event.name) {
                "conversation.created" -> chats.prepend(event.payload.decode("conversation"))
                "conversation.read" -> event.payload.text("conversation_id")?.let { id -> chats.update(id) { it.copy(unreadCount = 0) } }
                "message.deleted" -> if (chats.loaded) chats.refresh()
                "conversation.updated" -> updated(event.payload.text("conversation_id"), event.payload.decode("last_message"))
            }
        }
        onReconnect { if (chats.loaded) chats.refresh() }
    }

    private suspend fun updated(id: String?, message: Message) {
        val chat = chats.items.firstOrNull { it.id == id } ?: return chats.refresh()
        val unread = if (message.user.id == session.account?.id) chat.unreadCount else chat.unreadCount + 1
        chats.prepend(chat.copy(lastMessage = message, unreadCount = unread))
    }
}

@Composable
fun ChatsScreen(nav: Navigator) {
    val model = model { ChatsModel(it) }
    val me = LocalApp.current.session.account?.id ?: return
    Screen(
        stringResource(R.string.tab_chat),
        model,
        actions = { IconButton(onClick = { nav.open(NewChatKey) }) { Icon(Icons.Rounded.Add, stringResource(R.string.chat_new)) } },
    ) { padding ->
        PagedList(
            model.chats,
            { it.id },
            padding = padding,
            empty = { Empty(R.string.chat_empty) { Button(onClick = { nav.open(NewChatKey) }) { Text(stringResource(R.string.chat_new)) } } },
        ) { chat ->
            val title = chat.titleFor(me)
            ListItem(
                headlineContent = { Text(title, fontWeight = if (chat.unreadCount > 0) FontWeight.Bold else FontWeight.SemiBold, maxLines = 1) },
                supportingContent = chat.lastMessage?.let { { Text(rich(it.body.ifEmpty { stringResource(R.string.chat_media) }), maxLines = 1, overflow = TextOverflow.Ellipsis) } },
                leadingContent = { Avatar(title, chat.others(me).singleOrNull()?.avatarUrl, size = 48.dp) },
                trailingContent = {
                    Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(ago(chat.lastMessage?.createdAt ?: chat.createdAt), style = MaterialTheme.typography.labelSmall)
                        if (chat.unreadCount > 0) Badge(containerColor = MaterialTheme.colorScheme.primary) { Text("${chat.unreadCount}") }
                    }
                },
                modifier = Modifier.clickable { nav.open(ChatKey(chat.id, title)) },
            )
        }
    }
}

data class Outgoing(val clientId: String, val text: String, val failed: Boolean = false)

class ChatModel(app: SwoollApp, private val id: String) : ScreenModel(app) {
    private val topic = "chat:$id"
    private var typedAt = 0L
    private var typingJob: Job? = null
    private var presences = emptyMap<String, Set<String>>()

    val messages = pager<Message>({ it.id }) { api.messages(id, it) }
    var chat by mutableStateOf<Conversation?>(null)
        private set
    var outgoing by mutableStateOf(emptyList<Outgoing>())
        private set
    var online by mutableStateOf(emptySet<String>())
        private set
    var typing by mutableStateOf<String?>(null)
        private set
    var gone by mutableStateOf(false)
        private set
    var draft by mutableStateOf("")
        private set

    init {
        viewModelScope.launch {
            messages.refresh()
            socket.topic(topic) { body("after_id" to (messages.items.firstOrNull()?.id ?: FIRST_ID)) }.collect(::receive)
        }
    }

    private suspend fun receive(event: LiveEvent) {
        when (event) {
            is LiveEvent.Joined -> {
                chat = event.state.decode("conversation")
                if (!messages.loaded || event.state.text("has_more") == "true") {
                    messages.refresh()
                } else {
                    event.state.decode<List<Message>>("messages").forEach(::received)
                }
                outgoing.filter { it.failed }.forEach { retry(it) }
            }
            is LiveEvent.Refused -> gone = true
            is LiveEvent.Closed -> gone = true
            is LiveEvent.Received -> when (event.name) {
                "message.created" -> received(event.payload.decode("message"))
                "message.deleted" -> event.payload.text("id")?.let(messages::remove)
                "message.read" -> chat = chat?.let { current ->
                    current.copy(
                        participants = current.participants.map {
                            if (it.id == event.payload.text("user_id")) it.copy(lastReadMessageId = event.payload.text("last_read_message_id")) else it
                        },
                    )
                }
                "typing" -> typed(event.payload)
                "presence_state" -> presence(emptyMap(), event.payload, JsonObject(emptyMap()))
                "presence_diff" -> presence(presences, event.payload.getValue("joins").jsonObject, event.payload.getValue("leaves").jsonObject)
                "participant.left" -> event.payload.decode<User>("user").let { left ->
                    chat = chat?.let { it.copy(participants = it.participants.filterNot { person -> person.id == left.id }) }
                }
                "access.revoked" -> gone = true
            }
        }
    }

    private fun received(message: Message) {
        messages.prepend(message)
        if (message.user.id == session.account?.id) {
            outgoing = outgoing.filterNot { it.clientId == message.clientId }
        } else {
            typing = null
        }
    }

    private fun typed(payload: JsonObject) {
        val person = chat?.participants?.firstOrNull { it.id == payload.text("user_id") } ?: return
        if (person.id == session.account?.id) return
        typingJob?.cancel()
        typing = person.name.takeIf { payload.text("typing") == "true" }
        typingJob = viewModelScope.launch { delay(4_000); typing = null }
    }

    private fun presence(base: Map<String, Set<String>>, joins: JsonObject, leaves: JsonObject) {
        val next = base.toMutableMap()
        joins.forEach { (user, state) -> next[user] = next[user].orEmpty() + refs(state.jsonObject) }
        leaves.forEach { (user, state) ->
            val rest = next[user].orEmpty() - refs(state.jsonObject)
            if (rest.isEmpty()) next.remove(user) else next[user] = rest
        }
        presences = next
        online = next.keys - setOfNotNull(session.account?.id)
    }

    private fun refs(state: JsonObject): Set<String> =
        state.getValue("metas").jsonArray.mapNotNull { it.jsonObject.text("phx_ref") }.toSet()

    fun type(text: String) {
        draft = text.take(4000)
        val now = System.currentTimeMillis()
        if (draft.isNotBlank() && now - typedAt > 2_500) {
            typedAt = now
            socket.signal(topic, "typing", body("typing" to true))
        }
    }

    fun send() {
        val message = Outgoing(UUID.randomUUID().toString(), draft.trim())
        draft = ""
        typedAt = 0
        outgoing = outgoing + message
        deliver(message)
    }

    fun retry(message: Outgoing) {
        outgoing = outgoing.map { if (it.clientId == message.clientId) it.copy(failed = false) else it }
        deliver(message)
    }

    private fun deliver(message: Outgoing) {
        viewModelScope.launch {
            try {
                received(api.sendMessage(id, message.text, message.clientId))
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (failure: Exception) {
                outgoing = outgoing.map { if (it.clientId == message.clientId) it.copy(failed = true) else it }
                if (failure is ApiException) error = failure
            }
        }
    }

    fun delete(message: Message) {
        quietly {
            api.deleteMessage(message.id)
            messages.remove(message.id)
        }
    }

    fun markRead() {
        val newest = messages.items.firstOrNull() ?: return
        val mine = chat?.participants?.firstOrNull { it.id == session.account?.id } ?: return
        if ((mine.lastReadMessageId ?: "") >= newest.id) return
        viewModelScope.launch { runCatching { api.markRead(id, newest.id) } }
    }

    private companion object {
        const val FIRST_ID = "00000000-0000-0000-0000-000000000000"
    }
}

@Composable
fun ChatScreen(id: String, title: String, nav: Navigator) {
    val model = model(id) { ChatModel(it, id) }
    val me = LocalApp.current.session.account?.id ?: return
    val state = rememberLazyListState()
    var resumed by remember { mutableStateOf(false) }
    LifecycleResumeEffect(id) {
        resumed = true
        onPauseOrDispose { resumed = false }
    }
    LaunchedEffect(resumed, model.messages.items.firstOrNull()?.id, model.chat?.id) { if (resumed) model.markRead() }
    LaunchedEffect(model.messages.items.firstOrNull()?.id, model.outgoing.size) { if (state.firstVisibleItemIndex < 3) state.animateScrollToItem(0) }
    LaunchedEffect(state) {
        snapshotFlow { (state.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0) >= state.layoutInfo.totalItemsCount - 5 }
            .collect { if (it) model.messages.more() }
    }
    Screen(
        title,
        model,
        onBack = nav::back,
        actions = {
            if (model.online.isNotEmpty()) {
                Text(stringResource(R.string.chat_online), Modifier.padding(end = 16.dp), color = Plate.Green, style = MaterialTheme.typography.labelLarge)
            }
        },
        bottom = {
            if (!model.gone) {
                Surface(color = MaterialTheme.colorScheme.surfaceContainer) {
                    Column(Modifier.navigationBarsPadding().imePadding().padding(12.dp, 8.dp)) {
                        model.typing?.let { Text(stringResource(R.string.typing_one, it), style = MaterialTheme.typography.labelMedium) }
                        Composer(model.draft, model::type, R.string.chat_hint, model.draft.isNotBlank(), model::send)
                    }
                }
            }
        },
    ) { padding ->
        val group = model.chat?.kind == "group"
        val readUpTo = model.chat?.others(me)?.mapNotNull { it.lastReadMessageId }?.maxOrNull()
        val lastRead = model.messages.items.firstOrNull { it.user.id == me && readUpTo != null && it.id <= readUpTo }?.id
        LazyColumn(
            Modifier.padding(padding).fillMaxSize(),
            state,
            PaddingValues(12.dp),
            reverseLayout = true,
            verticalArrangement = Arrangement.spacedBy(6.dp, Alignment.Bottom),
        ) {
            items(model.outgoing.reversed(), key = { it.clientId }) { message ->
                Bubble(
                    message.text, true, null,
                    stringResource(if (message.failed) R.string.chat_failed else R.string.chat_sending),
                    onClick = if (message.failed) ({ model.retry(message) }) else null,
                )
            }
            items(model.messages.items, key = { it.id }) { message ->
                val mine = message.user.id == me
                Bubble(
                    message.body, mine, message.user.name.takeIf { group && !mine },
                    if (message.id == lastRead) stringResource(R.string.chat_read) else null,
                    menu = { ContentMenu(mine, stringResource(R.string.chat_delete), { model.delete(message) }, { model.report("message", message.id, it) }) },
                    media = message.media,
                )
            }
            item(key = "footer") {
                val failure = model.messages.error
                if (model.messages.loading) Loading() else if (failure != null) Text(failure.describe(androidx.compose.ui.platform.LocalContext.current))
            }
        }
    }
}

@Composable
private fun Bubble(
    text: String, mine: Boolean, author: String?, status: String?, onClick: (() -> Unit)? = null, menu: (@Composable () -> Unit)? = null,
    media: List<Media> = emptyList(),
) {
    val colors = MaterialTheme.colorScheme
    Column(Modifier.fillMaxWidth(), horizontalAlignment = if (mine) Alignment.End else Alignment.Start) {
        if (author != null) Text(author, Modifier.padding(horizontal = 8.dp), style = MaterialTheme.typography.labelMedium, color = colors.onSurfaceVariant)
        androidx.compose.foundation.layout.Row(verticalAlignment = Alignment.CenterVertically) {
            Surface(
                color = if (mine) colors.primaryContainer else colors.surfaceContainerHigh,
                shape = MaterialTheme.shapes.large,
                modifier = Modifier.widthIn(max = 300.dp).then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier),
            ) {
                Column {
                    if (media.isNotEmpty()) MediaPager(media, author.orEmpty(), Modifier.widthIn(max = 260.dp))
                    if (text.isNotEmpty()) Text(rich(text), Modifier.padding(14.dp, 9.dp), style = MaterialTheme.typography.bodyLarge)
                }
            }
            menu?.invoke()
        }
        if (status != null) Text(status, Modifier.padding(horizontal = 8.dp), style = MaterialTheme.typography.labelSmall, color = colors.onSurfaceVariant)
    }
}

class PeopleModel(app: SwoollApp) : ScreenModel(app) {
    private var searching: Job? = null
    var query by mutableStateOf("")
        private set
    var chosen by mutableStateOf(emptyList<User>())
        private set
    val people = pager<User>({ it.id }) { api.searchUsers(query.trim(), it) }

    fun search(text: String) {
        query = text
        searching?.cancel()
        searching = viewModelScope.launch {
            delay(300)
            people.refresh()
        }
    }

    fun choose(user: User) {
        chosen = if (chosen.any { it.id == user.id }) chosen.filterNot { it.id == user.id } else chosen + user
    }

    fun open(title: String, done: (Conversation) -> Unit) = act {
        done(api.openConversation(chosen.map { it.username }, title.trim().takeIf { chosen.size > 1 }))
    }
}

@Composable
fun PeopleScreen(nav: Navigator) {
    val model = model { PeopleModel(it) }
    Screen(stringResource(R.string.people_search), model, onBack = nav::back) { padding ->
        PagedList(
            model.people, { it.id }, padding = padding,
            header = { item(key = "search") { SearchField(model.query, model::search, R.string.people_search, Modifier.padding(16.dp, 8.dp)) } },
            empty = { Empty(R.string.people_none) },
        ) { user -> PersonRow(user.name, user.username, user.avatarUrl, { nav.open(ProfileKey(user.username)) }) }
    }
}

@Composable
fun NewChatScreen(nav: Navigator) {
    val model = model { PeopleModel(it) }
    val me = LocalApp.current.session.account?.id ?: return
    var title by rememberSaveable { mutableStateOf("") }
    val group = model.chosen.size > 1
    Screen(
        stringResource(R.string.chat_new),
        model,
        onBack = nav::back,
        bottom = {
            if (model.chosen.isNotEmpty()) {
                Surface(color = MaterialTheme.colorScheme.surfaceContainer) {
                    Column(Modifier.navigationBarsPadding().imePadding().padding(16.dp), Arrangement.spacedBy(8.dp)) {
                        if (group) Field(title, { title = it.take(80) }, R.string.chat_group, capitalization = KeyboardCapitalization.Sentences)
                        Text(model.chosen.joinToString { it.name }, maxLines = 2)
                        Button(
                            onClick = { model.open(title) { nav.replace(ChatKey(it.id, it.titleFor(me))) } },
                            enabled = !model.busy && (!group || title.isNotBlank()),
                            shape = MaterialTheme.shapes.medium,
                            modifier = Modifier.fillMaxWidth().height(52.dp),
                        ) { Text(stringResource(R.string.chat_open)) }
                    }
                }
            }
        },
    ) { padding ->
        PagedList(
            model.people, { it.id }, padding = padding,
            header = { item(key = "search") { SearchField(model.query, model::search, R.string.people_search, Modifier.padding(16.dp, 8.dp)) } },
            empty = { Empty(R.string.people_none) },
        ) { user ->
            if (user.id != me) {
                PersonRow(user.name, user.username, user.avatarUrl, { model.choose(user) }) {
                    if (model.chosen.any { it.id == user.id }) Icon(Icons.Rounded.CheckCircle, null, tint = MaterialTheme.colorScheme.primary)
                }
            }
        }
    }
}
