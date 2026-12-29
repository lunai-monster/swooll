package app.swooll.android

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AddPhotoAlternate
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Videocam
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import app.swooll.core.Media
import coil3.compose.AsyncImage
import kotlinx.coroutines.CancellationException

data class Attachment(val uri: Uri, val media: Media? = null, val failed: Boolean = false)

class ComposeModel(app: SwoollApp) : ScreenModel(app) {
    var text by mutableStateOf("")
    var visibility by mutableStateOf("public")
    var attachments by mutableStateOf(emptyList<Attachment>())
        private set
    val ready: Boolean
        get() = attachments.all { it.media != null } && (text.isNotBlank() || attachments.isNotEmpty())

    fun attach(uris: List<Uri>) {
        val fresh = uris.distinct().filter { uri -> attachments.none { it.uri == uri } }.take(MAX_FILES - attachments.size)
        attachments = attachments + fresh.map { Attachment(it) }
        fresh.forEach(::upload)
    }

    fun retry(uri: Uri) {
        change(uri) { it.copy(failed = false) }
        upload(uri)
    }

    fun remove(uri: Uri) {
        attachments = attachments.filterNot { it.uri == uri }
    }

    fun publish(done: () -> Unit) = act {
        api.createPost(text.trim(), visibility, attachments.mapNotNull { it.media?.id }, null)
        done()
    }

    private fun upload(uri: Uri) {
        quietly {
            try {
                val media = app.uploader.upload(uri)
                change(uri) { it.copy(media = media) }
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (failure: Exception) {
                change(uri) { it.copy(failed = true) }
                throw failure
            }
        }
    }

    private fun change(uri: Uri, block: (Attachment) -> Attachment) {
        attachments = attachments.map { if (it.uri == uri) block(it) else it }
    }

    companion object {
        const val MAX_FILES = 10
    }
}

@Composable
fun ComposeScreen(nav: Navigator) {
    val model = model { ComposeModel(it) }
    val picker = rememberLauncherForActivityResult(PickMultipleVisualMedia(ComposeModel.MAX_FILES)) { model.attach(it) }
    Screen(
        stringResource(R.string.post_new),
        model,
        onBack = nav::back,
        actions = {
            Button(
                onClick = { model.publish(nav::back) },
                enabled = model.ready && !model.busy,
                modifier = Modifier.padding(end = 8.dp),
            ) { Text(stringResource(R.string.post_publish)) }
        },
    ) { padding ->
        Column(
            Modifier.padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp),
            Arrangement.spacedBy(16.dp),
        ) {
            OutlinedTextField(
                value = model.text,
                onValueChange = { model.text = it.take(2000) },
                placeholder = { Text(stringResource(R.string.post_hint)) },
                minLines = 5,
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                shape = MaterialTheme.shapes.medium,
                modifier = Modifier.fillMaxWidth(),
            )
            if (model.attachments.isNotEmpty()) {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(model.attachments, key = { it.uri.toString() }) { item ->
                        AttachmentTile(item, { model.retry(item.uri) }) { model.remove(item.uri) }
                    }
                }
            }
            if (model.attachments.size < ComposeModel.MAX_FILES) {
                OutlinedButton(onClick = { picker.launch(PickVisualMediaRequest(PickVisualMedia.ImageAndVideo)) }) {
                    Icon(Icons.Rounded.AddPhotoAlternate, null)
                    Text(stringResource(R.string.post_media), Modifier.padding(start = 8.dp))
                }
            }
            VisibilityPicker(model.visibility) { model.visibility = it }
        }
    }
}

@Composable
private fun AttachmentTile(item: Attachment, onRetry: () -> Unit, onRemove: () -> Unit) {
    val uploading = stringResource(R.string.post_uploading)
    Box(
        Modifier.size(132.dp).clip(MaterialTheme.shapes.medium).background(MaterialTheme.colorScheme.surfaceContainerHigh),
        Alignment.Center,
    ) {
        if (item.media?.kind == "video" || item.media == null) Icon(Icons.Rounded.Videocam, null)
        AsyncImage(item.media?.thumbnailUrl ?: item.uri, null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
        when {
            item.failed -> FilledTonalIconButton(onClick = onRetry) { Icon(Icons.Rounded.Refresh, stringResource(R.string.retry)) }
            item.media == null -> CircularProgressIndicator(Modifier.semantics { contentDescription = uploading })
        }
        FilledTonalIconButton(onClick = onRemove, modifier = Modifier.align(Alignment.TopEnd)) {
            Icon(Icons.Rounded.Close, stringResource(R.string.post_remove_media))
        }
    }
}
