package app.swooll.android

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import app.swooll.core.Post
import app.swooll.core.Workout
import app.swooll.core.decode
import kotlinx.coroutines.launch

class FeedModel(app: SwoollApp) : PostsModel(app) {
    val feed = pager<Post>({ it.id }) { api.feed(it) }
    val explore = pager<Post>({ it.id }) { api.explore(it) }
    override val lists = listOf(feed, explore)
    var hasNew by mutableStateOf(false)
        private set

    init {
        observePosts()
        onEvents { event ->
            if (event.name == "post.created") {
                val post = event.payload.decode<Post>("post")
                if (post.user.id == session.account?.id) feed.prepend(post) else hasNew = true
            }
            if (event.name == "relations.updated" && feed.loaded) feed.refresh()
        }
        onReconnect { if (feed.loaded) feed.refresh() }
    }

    suspend fun showNew() {
        hasNew = false
        feed.refresh()
    }
}

@Composable
fun FeedScreen(nav: Navigator) {
    val model = model { FeedModel(it) }
    val session = LocalApp.current.session
    val scope = rememberCoroutineScope()
    val feedState = rememberLazyListState()
    var tab by rememberSaveable { mutableIntStateOf(0) }
    Screen(
        stringResource(R.string.app_name),
        model,
        actions = {
            IconButton(onClick = { nav.open(PeopleKey) }) { Icon(Icons.Rounded.Search, stringResource(R.string.people_search)) }
            IconButton(onClick = { nav.open(NotificationsKey) }) {
                BadgedBox({ if (session.unread > 0) Badge { Text(if (session.unread > 99) "99+" else "${session.unread}") } }) {
                    Icon(Icons.Rounded.Notifications, stringResource(R.string.notifications))
                }
            }
        },
        floating = {
            ExtendedFloatingActionButton(
                onClick = { nav.open(ComposeKey) },
                icon = { Icon(Icons.Rounded.Add, null) },
                text = { Text(stringResource(R.string.post_new)) },
                containerColor = MaterialTheme.colorScheme.primary,
            )
        },
    ) { padding ->
        Column(Modifier.padding(padding).fillMaxSize()) {
            PrimaryTabRow(tab) {
                listOf(R.string.feed_following, R.string.feed_explore).forEachIndexed { index, label ->
                    Tab(tab == index, { tab = index }, text = { Text(stringResource(label)) })
                }
            }
            Box(Modifier.weight(1f)) {
                val card: @Composable (Post) -> Unit = { post ->
                    PostCard(post, nav, { model.toggleRespect(post) }, { model.delete(post) }, { model.report("post", post.id, it) })
                }
                if (tab == 0) {
                    PagedList(
                        model.feed,
                        { it.id },
                        state = feedState,
                        header = {
                            if (session.account?.emailConfirmed == false) item(key = "email") { EmailBanner { nav.open(EmailKey) } }
                            if (session.live.isNotEmpty()) item(key = "live") { LiveStrip(session.live, nav) }
                        },
                        empty = {
                            Empty(R.string.feed_empty) {
                                Button(onClick = { nav.open(PeopleKey) }) { Text(stringResource(R.string.feed_find)) }
                            }
                        },
                        row = card,
                    )
                    if (model.hasNew) {
                        Button(
                            onClick = { scope.launch { model.showNew(); feedState.scrollToItem(0) } },
                            modifier = Modifier.align(Alignment.TopCenter).padding(top = 8.dp),
                        ) { Text(stringResource(R.string.feed_new)) }
                    }
                } else {
                    PagedList(model.explore, { it.id }, empty = { Empty(R.string.explore_empty) }, row = card)
                }
            }
        }
    }
}

@Composable
private fun EmailBanner(onClick: () -> Unit) {
    Surface(onClick = onClick, color = MaterialTheme.colorScheme.tertiaryContainer, modifier = Modifier.fillMaxWidth()) {
        Text(stringResource(R.string.email_confirm_title), Modifier.padding(16.dp, 12.dp), fontWeight = FontWeight.SemiBold)
    }
}

@Composable
fun LiveStrip(workouts: List<Workout>, nav: Navigator) {
    Column {
        Section(stringResource(R.string.live_now))
        LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(workouts, key = { it.id }) { workout ->
                Column(
                    Modifier.width(76.dp).clickable { nav.open(WorkoutKey(workout.id)) }.padding(vertical = 4.dp),
                    Arrangement.spacedBy(4.dp),
                    Alignment.CenterHorizontally,
                ) {
                    BadgedBox({ Badge(containerColor = MaterialTheme.colorScheme.primary) }) {
                        Avatar(workout.user.name, workout.user.avatarUrl, size = 56.dp)
                    }
                    Text(workout.user.name, maxLines = 1, style = MaterialTheme.typography.labelMedium)
                    Text(
                        workout.title,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}
