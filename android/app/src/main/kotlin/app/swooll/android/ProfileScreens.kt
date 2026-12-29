package app.swooll.android

import android.app.LocaleManager
import android.net.Uri
import android.os.Build
import android.os.LocaleList
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.swooll.core.Conversation
import app.swooll.core.Notification
import app.swooll.core.Post
import app.swooll.core.Profile
import app.swooll.core.User
import app.swooll.core.WeightUnit
import app.swooll.core.WorkoutSet
import app.swooll.core.body
import app.swooll.core.decode
import app.swooll.core.formatWeight
import kotlinx.serialization.json.JsonNull

class ProfileModel(app: SwoollApp, private val username: String) : PostsModel(app) {
    var profile by mutableStateOf<Profile?>(null)
        private set
    var records by mutableStateOf(emptyList<WorkoutSet>())
        private set
    var failure by mutableStateOf<Throwable?>(null)
        private set
    val posts = pager<Post>({ it.id }) { api.userPosts(username, it) }
    override val lists = listOf(posts)

    init {
        observePosts()
        onEvents { event ->
            if (event.name == "post.created") {
                val post = event.payload.decode<Post>("post")
                if (post.user.username == username && posts.loaded) posts.prepend(post)
            }
        }
        load()
    }

    fun load() {
        quietly {
            failure = null
            try {
                profile = api.profile(username)
                records = api.records(username)
            } catch (error: Exception) {
                failure = error
                throw error
            }
        }
    }

    fun follow(following: Boolean) = act {
        api.setFollowing(username, following)
        profile = api.profile(username)
        posts.refresh()
    }

    fun block(done: () -> Unit) = act {
        api.setBlocked(username, true)
        done()
    }

    fun message(done: (Conversation) -> Unit) = act { done(api.openConversation(listOf(username))) }
}

@Composable
fun ProfileScreen(username: String, nav: Navigator, root: Boolean = false) {
    val model = model(username) { ProfileModel(it, username) }
    val account = LocalApp.current.session.account ?: return
    val mine = username == account.username
    LaunchedEffect(account) { if (mine && model.profile != null) model.load() }
    Screen(
        "@$username",
        model,
        onBack = if (root) null else nav::back,
        actions = {
            if (mine) {
                IconButton(onClick = { nav.open(SettingsKey) }) { Icon(Icons.Rounded.Settings, stringResource(R.string.settings)) }
            } else {
                model.profile?.let { PersonMenu(it, model, nav) }
            }
        },
    ) { padding ->
        val profile = model.profile
        if (profile == null) {
            Box(Modifier.padding(padding)) { model.failure?.let { Failure(it, model::load) } ?: Loading() }
            return@Screen
        }
        PagedList(
            model.posts, { it.id }, padding = padding,
            header = {
                item(key = "profile") { ProfileHeader(profile, mine, model, nav, account.id) }
                if (model.records.isNotEmpty()) item(key = "records") { Records(model.records, account.unit) }
                item(key = "posts") { Section(stringResource(R.string.posts)) }
            },
            empty = { Empty(R.string.profile_no_posts) },
        ) { post -> PostCard(post, nav, { model.toggleRespect(post) }, { model.delete(post) }, { model.report("post", post.id, it) }) }
    }
}

@Composable
private fun PersonMenu(profile: Profile, model: ProfileModel, nav: Navigator) {
    var open by remember { mutableStateOf(false) }
    var blocking by remember { mutableStateOf(false) }
    var reporting by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { open = true }) { Icon(Icons.Rounded.MoreVert, stringResource(R.string.more)) }
        DropdownMenu(open, { open = false }) {
            DropdownMenuItem({ Text(stringResource(R.string.report)) }, { open = false; reporting = true })
            DropdownMenuItem({ Text(stringResource(R.string.block)) }, { open = false; blocking = true })
        }
    }
    if (blocking) Confirm(stringResource(R.string.block_confirm), R.string.block, { blocking = false }) { model.block(nav::back) }
    if (reporting) ReportDialog({ reporting = false }) { model.report("user", profile.id, it) }
}

@Composable
private fun ProfileHeader(profile: Profile, mine: Boolean, model: ProfileModel, nav: Navigator, me: String) {
    Column(Modifier.padding(16.dp, 8.dp), Arrangement.spacedBy(12.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Avatar(profile.name, profile.avatarUrl, size = 80.dp)
            Column {
                Text(profile.name, style = MaterialTheme.typography.headlineSmall)
                Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Text(pluralStringResource(R.plurals.followers_count, profile.followersCount, profile.followersCount))
                    Text("${profile.followingCount} ${stringResource(R.string.following).lowercase()}")
                }
                if (profile.followsMe) Text(stringResource(R.string.follows_you), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        profile.bio?.takeIf { it.isNotBlank() }?.let { Text(it) }
        if (!mine) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (profile.followedByMe) {
                    OutlinedButton({ model.follow(false) }, Modifier.weight(1f), !model.busy, MaterialTheme.shapes.medium) { Text(stringResource(R.string.unfollow)) }
                } else {
                    Button({ model.follow(true) }, Modifier.weight(1f), !model.busy, MaterialTheme.shapes.medium) { Text(stringResource(R.string.follow)) }
                }
                OutlinedButton(
                    { model.message { nav.open(ChatKey(it.id, it.titleFor(me))) } }, Modifier.weight(1f), !model.busy, MaterialTheme.shapes.medium,
                ) { Text(stringResource(R.string.message)) }
            }
        }
    }
}

@Composable
private fun Records(records: List<WorkoutSet>, unit: WeightUnit) {
    Column {
        Section(stringResource(R.string.records))
        records.sortedByDescending { it.weightKg }.take(6).forEach { set ->
            Row(Modifier.fillMaxWidth().padding(16.dp, 6.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(set.exercise.name, Modifier.weight(1f))
                Text(stringResource(R.string.set_line, formatWeight(set.weight(unit)), unit.symbol, set.reps), style = Numbers.copy(fontSize = 18.sp))
            }
        }
    }
}

class NotificationsModel(app: SwoollApp) : ScreenModel(app) {
    val items = pager<Notification>({ it.id }) { cursor ->
        api.notifications(cursor).also { if (cursor == null && session.unread > 0) api.readNotifications() }
    }

    init {
        onEvents { event ->
            if (event.name == "notification.created" && items.loaded) {
                items.prepend(event.payload.decode("notification"))
                quietly { api.readNotifications() }
            }
        }
    }
}

@Composable
fun NotificationsScreen(nav: Navigator) {
    val model = model { NotificationsModel(it) }
    Screen(stringResource(R.string.notifications), model, onBack = nav::back) { padding ->
        PagedList(model.items, { it.id }, padding = padding, empty = { Empty(R.string.notifications_none) }) { item ->
            val label = when (item.kind) {
                "respect" -> R.string.notif_respect
                "comment" -> R.string.notif_comment
                "remark_reply" -> R.string.notif_reply
                "remark_mention" -> R.string.notif_mention
                else -> R.string.notif_follow
            }
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                Avatar(item.actor.name, item.actor.avatarUrl)
                TextButton(
                    onClick = { nav.open(item.postId?.let(::PostKey) ?: ProfileKey(item.actor.username)) },
                    modifier = Modifier.weight(1f),
                ) {
                    Text(
                        stringResource(label, item.actor.name),
                        Modifier.weight(1f),
                        color = MaterialTheme.colorScheme.onSurface,
                        fontWeight = if (item.readAt == null) FontWeight.Bold else FontWeight.Normal,
                    )
                }
                Text(ago(item.createdAt), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

class SettingsModel(app: SwoollApp) : ScreenModel(app) {
    fun save(name: String, bio: String) = act {
        session.update(api.updateMe(body("name" to name.trim(), "bio" to bio.trim().ifEmpty { JsonNull })))
        notice = R.string.settings_saved
    }

    fun units(system: String) = act { session.update(api.updateMe(body("unit_system" to system))) }

    fun avatar(uri: Uri) = act {
        val media = app.uploader.upload(uri)
        session.update(api.updateMe(body("avatar_media_id" to media.id)))
    }

    fun logout() = act { session.logout() }

    fun delete(password: String) = act {
        api.deleteAccount(password)
        session.clear()
    }
}

@Composable
fun SettingsScreen(nav: Navigator) {
    val model = model { SettingsModel(it) }
    val account = LocalApp.current.session.account ?: return
    var name by rememberSaveable { mutableStateOf(account.name) }
    var bio by rememberSaveable { mutableStateOf(account.bio.orEmpty()) }
    var deleting by rememberSaveable { mutableStateOf(false) }
    val picker = rememberLauncherForActivityResult(PickVisualMedia()) { uri -> if (uri != null) model.avatar(uri) }
    Screen(stringResource(R.string.settings), model, onBack = nav::back) { padding ->
        Column(
            Modifier.padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp),
            Arrangement.spacedBy(14.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Avatar(account.name, account.avatarUrl, size = 72.dp)
                TextButton(onClick = { picker.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly)) }, enabled = !model.busy) {
                    Text(stringResource(R.string.settings_photo))
                }
            }
            Field(name, { name = it.take(60) }, R.string.auth_name, capitalization = KeyboardCapitalization.Words)
            Field(bio, { bio = it.take(300) }, R.string.settings_bio, capitalization = KeyboardCapitalization.Sentences, lines = 4)
            Button(
                onClick = { model.save(name, bio) },
                enabled = !model.busy && name.isNotBlank() && (name != account.name || bio != account.bio.orEmpty()),
                shape = MaterialTheme.shapes.medium,
                modifier = Modifier.fillMaxWidth().height(52.dp),
            ) { Text(stringResource(R.string.save)) }
            Text(stringResource(R.string.settings_units), style = MaterialTheme.typography.labelLarge)
            Choice(listOf("metric" to "kg", "imperial" to "lb"), account.unitSystem) { model.units(it) }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) LanguagePicker()
            HorizontalDivider()
            if (!account.emailConfirmed) TextButton(onClick = { nav.open(EmailKey) }) { Text(stringResource(R.string.email_confirm_title)) }
            TextButton(onClick = { nav.open(BlockedKey) }) { Text(stringResource(R.string.settings_blocked)) }
            TextButton(onClick = { model.logout() }, enabled = !model.busy) { Text(stringResource(R.string.settings_logout)) }
            TextButton(onClick = { deleting = true }) {
                Text(stringResource(R.string.settings_delete), color = MaterialTheme.colorScheme.error)
            }
        }
    }
    if (deleting) {
        var password by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { deleting = false },
            title = { Text(stringResource(R.string.settings_delete)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(stringResource(R.string.settings_delete_note))
                    Password(password, { password = it }, R.string.auth_password, ContentType.Password)
                }
            },
            confirmButton = {
                TextButton(onClick = { deleting = false; model.delete(password) }, enabled = password.isNotEmpty()) {
                    Text(stringResource(R.string.settings_delete), color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = { TextButton(onClick = { deleting = false }) { Text(stringResource(R.string.cancel)) } },
        )
    }
}

@androidx.annotation.RequiresApi(Build.VERSION_CODES.TIRAMISU)
@Composable
private fun LanguagePicker() {
    val manager = LocalContext.current.getSystemService(LocaleManager::class.java)
    var open by remember { mutableStateOf(false) }
    val device = stringResource(R.string.settings_language_device)
    val options = listOf("" to device, "en" to "English", "pt-BR" to "Português (Brasil)", "es" to "Español")
    val current = manager.applicationLocales.toLanguageTags()
    Text(stringResource(R.string.settings_language), style = MaterialTheme.typography.labelLarge)
    Box {
        OutlinedButton(onClick = { open = true }, shape = MaterialTheme.shapes.medium, modifier = Modifier.fillMaxWidth()) {
            Text(options.firstOrNull { it.first == current }?.second ?: device)
        }
        DropdownMenu(open, { open = false }) {
            options.forEach { (tag, label) ->
                DropdownMenuItem({ Text(label) }, { open = false; manager.applicationLocales = LocaleList.forLanguageTags(tag) })
            }
        }
    }
}

class BlockedModel(app: SwoollApp) : ScreenModel(app) {
    val people = pager<User>({ it.id }) { api.blocked(it) }

    fun unblock(user: User) = act {
        api.setBlocked(user.username, false)
        people.remove(user.id)
    }
}

@Composable
fun BlockedScreen(nav: Navigator) {
    val model = model { BlockedModel(it) }
    Screen(stringResource(R.string.settings_blocked), model, onBack = nav::back) { padding ->
        PagedList(model.people, { it.id }, padding = padding, empty = { Empty(R.string.settings_blocked_none) }) { user ->
            PersonRow(user.name, user.username, user.avatarUrl, {}) {
                TextButton(onClick = { model.unblock(user) }, enabled = !model.busy) { Text(stringResource(R.string.unblock)) }
            }
        }
    }
}

class EmailModel(app: SwoollApp) : ScreenModel(app) {
    fun confirm(code: String, done: () -> Unit) = act {
        session.update(api.confirmEmail(code))
        done()
    }

    fun resend() = act {
        api.requestEmailCode()
        notice = R.string.email_resent
    }
}

@Composable
fun EmailScreen(nav: Navigator) {
    val model = model { EmailModel(it) }
    val email = LocalApp.current.session.account?.email ?: return
    var code by rememberSaveable { mutableStateOf("") }
    Screen(stringResource(R.string.email_confirm_title), model, onBack = nav::back) { padding ->
        Column(Modifier.padding(padding).imePadding().padding(16.dp), Arrangement.spacedBy(14.dp)) {
            Text(stringResource(R.string.email_confirm_note, email))
            Field(code, { code = it.filter(Char::isDigit).take(6) }, R.string.auth_code, type = ContentType.SmsOtpCode, keyboard = KeyboardType.NumberPassword)
            Button(
                onClick = { model.confirm(code, nav::back) },
                enabled = code.length == 6 && !model.busy,
                shape = MaterialTheme.shapes.medium,
                modifier = Modifier.fillMaxWidth().height(52.dp),
            ) { Text(stringResource(R.string.email_confirm)) }
            TextButton(onClick = { model.resend() }, enabled = !model.busy) { Text(stringResource(R.string.email_resend)) }
        }
    }
}
