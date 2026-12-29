package app.swooll.android

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewModelScope
import app.swooll.core.Comment
import app.swooll.core.LiveEvent
import app.swooll.core.Post
import app.swooll.core.User
import app.swooll.core.decode
import app.swooll.core.int
import app.swooll.core.text
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class PostModel(app: SwoollApp, private val id: String) : ScreenModel(app) {
    private val topic = "post:$id"
    private var typingJob: Job? = null
    private var typedAt = 0L

    var post by mutableStateOf<Post?>(null)
        private set
    var gone by mutableStateOf(false)
        private set
    var typing by mutableStateOf<String?>(null)
        private set
    var draft by mutableStateOf("")
        private set
    val comments = pager<Comment>({ it.id }) { api.comments(id, it) }

    init {
        viewModelScope.launch { app.postEdits.collect { if (it.id == id) post = it } }
        viewModelScope.launch { socket.topic(topic).collect(::receive) }
    }

    private suspend fun receive(event: LiveEvent) {
        when (event) {
            is LiveEvent.Joined -> {
                change(event.state.decode("post"))
                if (comments.loaded) comments.refresh()
            }
            is LiveEvent.Refused -> gone = true
            is LiveEvent.Closed -> gone = true
            is LiveEvent.Received -> when (event.name) {
                "post.respected" -> post?.let { change(it.copy(respectsCount = event.payload.int("respects_count") ?: it.respectsCount)) }
                "comment.created" -> {
                    comments.prepend(event.payload.decode("comment"))
                    typing = null
                    post?.let { change(it.copy(commentsCount = it.commentsCount + 1)) }
                }
                "comment.deleted" -> {
                    event.payload.text("id")?.let(comments::remove)
                    post?.let { change(it.copy(commentsCount = (it.commentsCount - 1).coerceAtLeast(0))) }
                }
                "typing" -> {
                    typing = event.payload.decode<User>("user").name
                    typingJob?.cancel()
                    typingJob = viewModelScope.launch { delay(4_000); typing = null }
                }
                "post.deleted", "access.revoked" -> gone = true
            }
        }
    }

    private suspend fun change(next: Post) {
        post = next
        app.postEdits.emit(next)
    }

    fun type(text: String) {
        draft = text.take(1000)
        val now = System.currentTimeMillis()
        if (draft.isNotBlank() && now - typedAt > 2_500) {
            typedAt = now
            socket.signal(topic, "typing")
        }
    }

    fun send() = act {
        api.createComment(id, draft.trim())
        draft = ""
    }

    fun respect() {
        post?.let { current -> quietly { app.respect(current) } }
    }

    fun delete(done: () -> Unit) = act {
        api.deletePost(id)
        done()
    }

    fun deleteComment(comment: Comment) {
        quietly { api.deleteComment(comment.id) }
    }
}

@Composable
fun PostScreen(id: String, nav: Navigator) {
    val model = model(id) { PostModel(it, id) }
    val me = LocalApp.current.session.account?.id
    Screen(
        stringResource(R.string.post_title),
        model,
        onBack = nav::back,
        bottom = { if (!model.gone) CommentBox(model) },
    ) { padding ->
        val post = model.post
        if (model.gone) {
            Column(Modifier.padding(padding)) { Empty(R.string.post_gone) }
            return@Screen
        }
        if (post == null) {
            Loading(Modifier.padding(padding))
            return@Screen
        }
        PagedList(
            model.comments,
            { it.id },
            padding = padding,
            header = {
                item(key = "post") {
                    PostCard(post, nav, model::respect, { model.delete(nav::back) }, { model.report("post", id, it) }, openable = false)
                }
            },
            empty = { Empty(R.string.comment_none) },
        ) { comment ->
            Row(Modifier.fillMaxWidth().padding(start = 16.dp, top = 12.dp), Arrangement.spacedBy(12.dp)) {
                Avatar(comment.user.name, comment.user.avatarUrl, size = 32.dp, modifier = Modifier.clickable { nav.open(ProfileKey(comment.user.username)) })
                Column(Modifier.weight(1f)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(comment.user.name, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium)
                        Text(ago(comment.createdAt), color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
                    }
                    Text(rich(comment.body))
                }
                val mine = comment.user.id == me
                ContentMenu(
                    mine,
                    comment.body.take(80),
                    { model.deleteComment(comment) },
                    { model.report("comment", comment.id, it) },
                    canDelete = mine || post.user.id == me,
                )
            }
        }
    }
}

@Composable
private fun CommentBox(model: PostModel) {
    Surface(color = MaterialTheme.colorScheme.surfaceContainer) {
        Column(Modifier.navigationBarsPadding().imePadding().padding(12.dp, 8.dp)) {
            model.typing?.let {
                Text(stringResource(R.string.typing_one, it), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Composer(model.draft, model::type, R.string.comment_hint, model.draft.isNotBlank() && !model.busy) { model.send() }
        }
    }
}

@Composable
fun Composer(value: String, onChange: (String) -> Unit, hint: Int, enabled: Boolean, onSend: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        OutlinedTextField(
            value = value,
            onValueChange = onChange,
            placeholder = { Text(stringResource(hint)) },
            maxLines = 5,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
            shape = MaterialTheme.shapes.large,
            modifier = Modifier.weight(1f),
        )
        IconButton(onClick = onSend, enabled = enabled) {
            Icon(Icons.AutoMirrored.Rounded.Send, stringResource(R.string.send))
        }
    }
}
