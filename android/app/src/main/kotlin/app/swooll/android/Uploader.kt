package app.swooll.android

import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import app.swooll.core.LiveEvent
import app.swooll.core.Media
import app.swooll.core.decode
import java.io.File
import java.io.IOException
import java.util.UUID
import kotlin.math.max
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.filterIsInstance
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import okhttp3.RequestBody.Companion.asRequestBody

class ProcessingFailed : Exception()

class Uploader(private val context: Context, private val session: Session) {
    suspend fun upload(uri: Uri): Media {
        val (file, type) = withContext(Dispatchers.IO) { prepare(uri) }
        try {
            val grant = session.api.createUpload(type, file.length())
            session.api.upload(grant.upload, file.asRequestBody(null))
            session.api.completeUpload(grant.media.id)
            return awaitReady(grant.media.id)
        } finally {
            file.delete()
        }
    }

    private suspend fun awaitReady(id: String): Media {
        repeat(MAX_CHECKS) {
            val media = session.api.media(id)
            if (media.status == "ready") return media
            if (media.status == "failed") throw ProcessingFailed()
            withTimeoutOrNull(CHECK_INTERVAL) {
                session.events.filterIsInstance<LiveEvent.Received>().first {
                    it.name in listOf("media.ready", "media.failed") && it.payload.decode<Media>("media").id == id
                }
            }
        }
        throw ProcessingFailed()
    }

    private fun prepare(uri: Uri): Pair<File, String> {
        val type = context.contentResolver.getType(uri).orEmpty()
        val file = File(context.cacheDir, "upload-${UUID.randomUUID()}")
        try {
            if (type.startsWith("image/") && type !in DIRECT_IMAGES) {
                val source = ImageDecoder.createSource(context.contentResolver, uri)
                val bitmap = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
                    decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                    val largest = max(info.size.width, info.size.height)
                    decoder.setTargetSampleSize((largest / MAX_SIDE).coerceAtLeast(1))
                }
                file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 90, it) }
                return file to "image/jpeg"
            }
            val input = context.contentResolver.openInputStream(uri) ?: throw IOException("Unreadable file")
            input.use { source -> file.outputStream().use { source.copyTo(it) } }
            return file to type
        } catch (error: Exception) {
            file.delete()
            throw error
        }
    }

    private companion object {
        val DIRECT_IMAGES = setOf("image/jpeg", "image/png", "image/webp")
        const val MAX_SIDE = 2048
        const val CHECK_INTERVAL = 3_000L
        const val MAX_CHECKS = 100
    }
}
