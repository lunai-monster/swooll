package app.swooll.android

import android.text.format.DateUtils
import androidx.annotation.StringRes
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.swooll.core.WeightUnit
import app.swooll.core.formatWeight
import app.swooll.core.platesPerSide
import coil3.compose.AsyncImage
import coil3.request.ImageRequest
import coil3.request.crossfade
import java.time.Instant
import kotlin.math.abs
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Screen(
    title: String,
    model: ScreenModel? = null,
    onBack: (() -> Unit)? = null,
    actions: @Composable () -> Unit = {},
    floating: @Composable () -> Unit = {},
    bottom: @Composable () -> Unit = {},
    content: @Composable (PaddingValues) -> Unit,
) {
    val snackbar = remember { SnackbarHostState() }
    val context = LocalContext.current
    LaunchedEffect(model?.error) {
        val failure = model?.error ?: return@LaunchedEffect
        snackbar.showSnackbar(failure.describe(context))
        if (model.error === failure) model.error = null
    }
    val notice = model?.notice?.let { stringResource(it) }
    LaunchedEffect(notice) {
        if (notice == null) return@LaunchedEffect
        snackbar.showSnackbar(notice)
        model.notice = null
    }
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(title, maxLines = 1) },
                navigationIcon = {
                    if (onBack != null) {
                        IconButton(onClick = onBack) {
                            Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back))
                        }
                    }
                },
                actions = { actions() },
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
        floatingActionButton = floating,
        bottomBar = bottom,
        content = content,
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun <T> PagedList(
    pager: Pager<T>,
    key: (T) -> String,
    modifier: Modifier = Modifier,
    padding: PaddingValues = PaddingValues(),
    state: LazyListState = rememberLazyListState(),
    empty: @Composable () -> Unit = {},
    header: LazyListScope.() -> Unit = {},
    row: @Composable (T) -> Unit,
) {
    val scope = rememberCoroutineScope()
    var pulled by remember { mutableStateOf(false) }
    LaunchedEffect(pager) { if (!pager.loaded) pager.refresh() }
    LaunchedEffect(pager, state) {
        snapshotFlow {
            val last = state.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
            last >= state.layoutInfo.totalItemsCount - 4 && pager.error == null
        }.collect { if (it && pager.loaded) pager.more() }
    }
    PullToRefreshBox(
        isRefreshing = pulled,
        onRefresh = {
            scope.launch {
                pulled = true
                pager.refresh()
                pulled = false
            }
        },
        modifier = modifier.padding(padding),
    ) {
        LazyColumn(state = state, modifier = Modifier.fillMaxWidth(), contentPadding = PaddingValues(bottom = 88.dp)) {
            header()
            items(pager.items, key = key) { row(it) }
            item(key = "footer") {
                when {
                    pager.error != null -> Failure(pager.error!!) { scope.launch { if (pager.loaded) pager.more() else pager.refresh() } }
                    pager.loading -> Loading()
                    pager.loaded && pager.items.isEmpty() -> empty()
                }
            }
        }
    }
}

@Composable
fun Loading(modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().padding(32.dp), Alignment.Center) { CircularProgressIndicator(Modifier.size(28.dp)) }
}

@Composable
fun Failure(error: Throwable, retry: () -> Unit) {
    Column(Modifier.fillMaxWidth().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(error.describe(LocalContext.current), textAlign = TextAlign.Center)
        TextButton(onClick = retry) { Text(stringResource(R.string.retry)) }
    }
}

@Composable
fun Empty(@StringRes text: Int, action: (@Composable () -> Unit)? = null) {
    Column(Modifier.fillMaxWidth().padding(40.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(stringResource(text), color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
        if (action != null) Box(Modifier.padding(top = 16.dp)) { action() }
    }
}

@Composable
fun Section(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        modifier.padding(start = 16.dp, end = 16.dp, top = 20.dp, bottom = 8.dp),
        style = MaterialTheme.typography.titleMedium,
    )
}

@Composable
fun imageOf(url: String): ImageRequest {
    val context = LocalContext.current
    return remember(url.substringBefore('?')) {
        val key = url.substringBefore('?')
        ImageRequest.Builder(context).data(url).memoryCacheKey(key).diskCacheKey(key).crossfade(true).build()
    }
}

@Composable
fun Avatar(name: String, url: String?, modifier: Modifier = Modifier, size: Dp = 40.dp) {
    Box(
        modifier.size(size).clip(CircleShape).background(MaterialTheme.colorScheme.secondaryContainer),
        Alignment.Center,
    ) {
        if (url == null) {
            Text(
                name.trim().take(1).uppercase(),
                color = MaterialTheme.colorScheme.onSecondaryContainer,
                fontWeight = FontWeight.Bold,
                fontSize = (size.value * 0.42f).sp,
            )
        } else {
            AsyncImage(imageOf(url), null, Modifier.size(size), contentScale = ContentScale.Crop)
        }
    }
}

@Composable
fun PersonRow(
    name: String,
    username: String,
    avatarUrl: String?,
    onClick: () -> Unit,
    trailing: (@Composable () -> Unit)? = null,
) {
    ListItem(
        headlineContent = { Text(name, fontWeight = FontWeight.SemiBold) },
        supportingContent = { Text("@$username") },
        leadingContent = { Avatar(name, avatarUrl) },
        trailingContent = trailing,
        modifier = Modifier.clickable(onClick = onClick),
    )
}

@Composable
fun ago(iso: String): String {
    val time = runCatching { Instant.parse(iso).toEpochMilli() }.getOrDefault(System.currentTimeMillis())
    val now = System.currentTimeMillis()
    if (now - time < DateUtils.MINUTE_IN_MILLIS) return stringResource(R.string.just_now)
    return DateUtils.getRelativeTimeSpanString(
        minOf(time, now), now, DateUtils.MINUTE_IN_MILLIS, DateUtils.FORMAT_ABBREV_RELATIVE,
    ).toString()
}

@Composable
fun elapsed(since: String, until: String?): String {
    val start = remember(since) { Instant.parse(since).toEpochMilli() }
    val now by produceState(System.currentTimeMillis(), since, until) {
        if (until != null) {
            value = Instant.parse(until).toEpochMilli()
            return@produceState
        }
        while (true) {
            value = System.currentTimeMillis()
            delay(1_000)
        }
    }
    return DateUtils.formatElapsedTime(((now - start) / 1_000).coerceAtLeast(0))
}

@Composable
fun Barbell(weight: Double, unit: WeightUnit, modifier: Modifier = Modifier) {
    val plates = remember(weight, unit) { platesPerSide(weight, unit) }
    val steel = MaterialTheme.colorScheme.outline
    val label = when {
        weight + 0.01 < unit.bar -> stringResource(R.string.bar_below)
        plates.isEmpty() -> stringResource(R.string.bar_empty)
        else -> stringResource(R.string.per_side, plates.joinToString(" + ") { formatWeight(it) })
    }
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Canvas(Modifier.fillMaxWidth().height(76.dp).semantics { contentDescription = label }) {
            val middle = size.height / 2
            val bar = 6.dp.toPx()
            val collar = size.width * 0.22f
            drawRoundRect(steel, Offset(size.width * 0.04f, middle - bar / 2), Size(size.width * 0.92f, bar), CornerRadius(bar / 2))
            for (side in listOf(-1, 1)) {
                val inner = size.width / 2 + side * (size.width / 2 - collar - 8.dp.toPx())
                drawRoundRect(steel, Offset(inner - 3.dp.toPx(), middle - 10.dp.toPx()), Size(6.dp.toPx(), 20.dp.toPx()), CornerRadius(4f))
                val gap = 2.dp.toPx()
                val room = collar - 14.dp.toPx()
                val thickness = minOf(12.dp.toPx(), room / plates.size.coerceAtLeast(1) - gap)
                plates.forEachIndexed { index, plate ->
                    val heaviest = unit.plates.first()
                    val height = size.height * (0.42f + 0.58f * (plate / heaviest).toFloat())
                    val start = inner + side * (6.dp.toPx() + index * (thickness + gap))
                    val left = if (side > 0) start else start - thickness
                    drawRoundRect(Plate.color(plate), Offset(left, middle - height / 2), Size(thickness, height), CornerRadius(3.dp.toPx()))
                }
            }
        }
        Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
fun PrBadge() {
    Surface(color = MaterialTheme.colorScheme.tertiary, shape = RoundedCornerShape(4.dp)) {
        Text(
            stringResource(R.string.pr),
            Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Black,
        )
    }
}

@Composable
fun LiveBadge() {
    Surface(color = MaterialTheme.colorScheme.primary, shape = RoundedCornerShape(4.dp)) {
        Text(
            stringResource(R.string.live),
            Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Black,
        )
    }
}

val Visibilities = listOf(
    "public" to R.string.visibility_public,
    "followers" to R.string.visibility_followers,
    "private" to R.string.visibility_private,
)

@Composable
fun VisibilityPicker(value: String, onChange: (String) -> Unit) {
    Column {
        Text(
            stringResource(R.string.visibility_label),
            Modifier.padding(bottom = 6.dp),
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Choice(Visibilities.map { (id, label) -> id to stringResource(label) }, value, onChange)
    }
}

@Composable
fun Choice(options: List<Pair<String, String>>, value: String, onChange: (String) -> Unit) {
    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
        options.forEachIndexed { index, (id, label) ->
            SegmentedButton(
                selected = id == value,
                onClick = { onChange(id) },
                shape = SegmentedButtonDefaults.itemShape(index, options.size),
                icon = {},
                label = { Text(label, maxLines = 1) },
            )
        }
    }
}

@Composable
fun SearchField(value: String, onChange: (String) -> Unit, @StringRes hint: Int, modifier: Modifier = Modifier) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        modifier = modifier.fillMaxWidth(),
        placeholder = { Text(stringResource(hint)) },
        leadingIcon = { Icon(Icons.Rounded.Search, null) },
        singleLine = true,
        shape = MaterialTheme.shapes.medium,
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PickerSheet(
    options: List<Pair<String, String>>,
    @StringRes hint: Int,
    @StringRes none: Int,
    onDismiss: () -> Unit,
    onPick: (String) -> Unit,
) {
    var query by rememberSaveable { mutableStateOf("") }
    val shown = remember(options, query) { options.filter { it.second.contains(query.trim(), ignoreCase = true) } }
    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
        SearchField(query, { query = it }, hint, Modifier.padding(horizontal = 16.dp))
        LazyColumn(Modifier.padding(top = 8.dp)) {
            items(shown, key = { it.first }) { (id, label) ->
                Text(label, Modifier.fillMaxWidth().clickable { onPick(id) }.padding(horizontal = 24.dp, vertical = 16.dp))
            }
            if (shown.isEmpty()) item { Empty(none) }
        }
    }
}

@Composable
fun Confirm(text: String, @StringRes action: Int, onDismiss: () -> Unit, onConfirm: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        text = { Text(text) },
        confirmButton = {
            TextButton(onClick = { onDismiss(); onConfirm() }) {
                Text(stringResource(action), color = MaterialTheme.colorScheme.error)
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}

private val Reasons = listOf(
    "spam" to R.string.reason_spam,
    "harassment" to R.string.reason_harassment,
    "hate" to R.string.reason_hate,
    "nudity" to R.string.reason_nudity,
    "violence" to R.string.reason_violence,
    "self_harm" to R.string.reason_self_harm,
    "impersonation" to R.string.reason_impersonation,
    "other" to R.string.reason_other,
)

@Composable
fun ReportDialog(onDismiss: () -> Unit, onPick: (String) -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(stringResource(R.string.report_title)) },
        text = {
            LazyColumn {
                items(Reasons) { (id, label) ->
                    Text(
                        stringResource(label),
                        Modifier.fillMaxWidth().clickable { onDismiss(); onPick(id) }.padding(vertical = 14.dp),
                        style = MaterialTheme.typography.bodyLarge,
                    )
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}

fun sameWeight(a: Double, b: Double) = abs(a - b) < 0.01
