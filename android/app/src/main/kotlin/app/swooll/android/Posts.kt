package app.swooll.android

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Comment
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.FitnessCenter
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.viewModelScope
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import app.swooll.core.Media
import app.swooll.core.Post
import app.swooll.core.WeightUnit
import app.swooll.core.Workout
import app.swooll.core.formatWeight
import app.swooll.core.text
import coil3.compose.AsyncImage
import kotlinx.coroutines.launch

abstract class PostsModel(app: SwoollApp) : ScreenModel(app) {
    protected abstract val lists: List<Pager<Post>>

    protected fun observePosts() {
        viewModelScope.launch {
            app.postEdits.collect { edited -> lists.forEach { it.update(edited.id) { edited } } }
        }
        onEvents { event ->
            if (event.name == "post.deleted") event.payload.text("id")?.let { id -> lists.forEach { it.remove(id) } }
        }
    }

    fun toggleRespect(post: Post) {
        quietly { app.respect(post) }
    }

    fun delete(post: Post) {
        quietly {
            api.deletePost(post.id)
            lists.forEach { it.remove(post.id) }
        }
    }
}

suspend fun SwoollApp.respect(post: Post) {
    val wanted = !post.respectedByMe
    postEdits.emit(post.copy(respectedByMe = wanted, respectsCount = post.respectsCount + if (wanted) 1 else -1))
    try {
        val state = session.api.setRespect(post.id, wanted)
        postEdits.emit(post.copy(respectedByMe = state.respectedByMe, respectsCount = state.respectsCount))
    } catch (error: Exception) {
        postEdits.emit(post)
        throw error
    }
}

@Composable
fun PostCard(
    post: Post,
    nav: Navigator,
    onRespect: () -> Unit,
    onDelete: () -> Unit,
    onReport: (String) -> Unit,
    openable: Boolean = true,
) {
    val account = LocalApp.current.session.account ?: return
    val mine = post.user.id == account.id
    Column(
        Modifier.fillMaxWidth()
            .then(if (openable) Modifier.clickable { nav.open(PostKey(post.id)) } else Modifier)
            .padding(top = 12.dp),
    ) {
        Row(Modifier.padding(start = 16.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Avatar(post.user.name, post.user.avatarUrl, modifier = Modifier.clickable { nav.open(ProfileKey(post.user.username)) })
            Column(
                Modifier.weight(1f).padding(horizontal = 12.dp).clickable { nav.open(ProfileKey(post.user.username)) },
            ) {
                Text(post.user.name, fontWeight = FontWeight.SemiBold, maxLines = 1)
                Text(
                    "@${post.user.username} · ${ago(post.createdAt)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                )
            }
            ContentMenu(mine, stringResource(R.string.post_delete_confirm), onDelete, onReport)
        }
        post.body?.takeIf { it.isNotBlank() }?.let {
            Text(it, Modifier.padding(horizontal = 16.dp, vertical = 8.dp), style = MaterialTheme.typography.bodyLarge)
        }
        if (post.media.isNotEmpty()) MediaPager(post.media, post.user.name, Modifier.padding(top = 8.dp))
        post.workout?.let { workout ->
            WorkoutSummary(workout, account.unit, Modifier.padding(16.dp, 8.dp)) { nav.open(WorkoutKey(workout.id)) }
        }
        Row(Modifier.padding(horizontal = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = onRespect) {
                val color = if (post.respectedByMe) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                Icon(Icons.Rounded.FitnessCenter, null, Modifier.size(20.dp), tint = color)
                Text("${stringResource(R.string.respect)} ${post.respectsCount}", Modifier.padding(start = 8.dp), color = color)
            }
            TextButton(onClick = { if (openable) nav.open(PostKey(post.id)) }) {
                val color = MaterialTheme.colorScheme.onSurfaceVariant
                val label = stringResource(R.string.comments)
                Icon(Icons.AutoMirrored.Rounded.Comment, label, Modifier.size(20.dp), tint = color)
                Text("${post.commentsCount}", Modifier.padding(start = 8.dp), color = color)
            }
        }
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
    }
}

@Composable
fun ContentMenu(mine: Boolean, confirm: String, onDelete: () -> Unit, onReport: (String) -> Unit, canDelete: Boolean = mine) {
    var open by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var reporting by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { open = true }) { Icon(Icons.Rounded.MoreVert, stringResource(R.string.more)) }
        DropdownMenu(open, { open = false }) {
            if (canDelete) DropdownMenuItem({ Text(stringResource(R.string.delete)) }, { open = false; deleting = true })
            if (!mine) DropdownMenuItem({ Text(stringResource(R.string.report)) }, { open = false; reporting = true })
        }
    }
    if (deleting) Confirm(confirm, R.string.delete, { deleting = false }, onDelete)
    if (reporting) ReportDialog({ reporting = false }, onReport)
}

@Composable
fun WorkoutSummary(workout: Workout, unit: WeightUnit, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Surface(onClick = onClick, modifier = modifier.fillMaxWidth(), color = MaterialTheme.colorScheme.surfaceContainer, shape = MaterialTheme.shapes.medium) {
        Column(Modifier.padding(16.dp), Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(workout.title, Modifier.weight(1f, fill = false), style = MaterialTheme.typography.titleMedium, maxLines = 1)
                if (workout.live) LiveBadge()
            }
            Text(
                "${pluralStringResource(R.plurals.sets_count, workout.sets.size, workout.sets.size)} · ${formatWeight(workout.volume(unit))} ${unit.symbol}",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            workout.sets.groupBy { it.exercise.id }.values.take(4).forEach { sets ->
                val best = sets.maxWith(compareBy({ it.weightKg }, { it.reps }))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(best.exercise.name, Modifier.weight(1f), maxLines = 1)
                    if (sets.any { it.isPr }) PrBadge()
                    Text(stringResource(R.string.set_line, formatWeight(best.weight(unit)), unit.symbol, best.reps), style = Numbers.copy(fontWeight = FontWeight.Bold))
                }
            }
        }
    }
}

@Composable
private fun MediaPager(media: List<Media>, author: String, modifier: Modifier = Modifier) {
    val state = rememberPagerState { media.size }
    var playing by remember { mutableStateOf<String?>(null) }
    val first = media.first()
    val ratio = ((first.width ?: 1).toFloat() / (first.height ?: 1)).coerceIn(0.8f, 1.91f)
    Box(modifier) {
        HorizontalPager(state) { index ->
            val item = media[index]
            Box(
                Modifier.fillMaxWidth().aspectRatio(ratio).background(MaterialTheme.colorScheme.surfaceContainerHigh),
                Alignment.Center,
            ) {
                val url = if (item.kind == "video") item.thumbnailUrl else item.url
                if (url != null) {
                    AsyncImage(imageOf(url), item.alt ?: stringResource(R.string.photo_of, author), Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
                }
                if (item.kind == "video" && item.url != null) {
                    val label = stringResource(R.string.video_play)
                    Surface(
                        onClick = { playing = item.url },
                        shape = CircleShape,
                        color = Color.Black.copy(alpha = 0.65f),
                        contentColor = Color.White,
                        modifier = Modifier.size(64.dp).semantics { contentDescription = label },
                    ) { Icon(Icons.Rounded.PlayArrow, null, Modifier.padding(14.dp)) }
                }
            }
        }
        if (media.size > 1) {
            Text(
                "${state.currentPage + 1}/${media.size}",
                Modifier.align(Alignment.TopEnd).padding(12.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.65f)).padding(10.dp, 4.dp),
                color = Color.White,
                style = MaterialTheme.typography.labelMedium,
            )
        }
    }
    playing?.let { VideoDialog(it) { playing = null } }
}

@Composable
private fun VideoDialog(url: String, onDismiss: () -> Unit) {
    val context = LocalContext.current
    val player = remember(url) {
        ExoPlayer.Builder(context).build().apply {
            setMediaItem(MediaItem.fromUri(url))
            prepare()
            playWhenReady = true
        }
    }
    DisposableEffect(player) { onDispose { player.release() } }
    Dialog(onDismiss, DialogProperties(usePlatformDefaultWidth = false)) {
        Box(Modifier.fillMaxSize().background(Color.Black)) {
            AndroidView({ PlayerView(it).apply { this.player = player } }, Modifier.fillMaxSize())
            IconButton(onClick = onDismiss, modifier = Modifier.align(Alignment.TopEnd).padding(8.dp)) {
                Icon(Icons.Rounded.Close, stringResource(R.string.close), tint = Color.White)
            }
        }
    }
}
