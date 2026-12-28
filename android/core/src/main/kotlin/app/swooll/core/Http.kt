package app.swooll.core

import java.io.IOException
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import okhttp3.Call
import okhttp3.Callback
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response

private val JsonType = "application/json".toMediaType()

class Http(
    baseUrl: String,
    val client: OkHttpClient,
    private val token: () -> String?,
    private val language: () -> String,
    private val onUnauthorized: (String) -> Unit,
) {
    private val base = "${baseUrl.trimEnd('/')}/api/v1".toHttpUrl()

    suspend fun send(
        method: String,
        path: String,
        body: JsonObject? = null,
        query: Map<String, String?> = emptyMap(),
    ): String {
        val url = base.newBuilder().addPathSegments(path).apply {
            query.forEach { (name, value) -> if (!value.isNullOrBlank()) addQueryParameter(name, value) }
        }.build()
        val sentToken = token()
        val payload = body?.toString()?.toRequestBody(JsonType)
            ?: if (method == "GET") null else ByteArray(0).toRequestBody(null)
        val request = Request.Builder().url(url)
            .header("Accept", "application/json")
            .header("Accept-Language", language())
            .apply { sentToken?.let { header("Authorization", "Bearer $it") } }
            .method(method, payload)
            .build()

        return withContext(Dispatchers.IO) {
            client.newCall(request).await().use { response ->
                val text = response.body.string()
                if (response.isSuccessful) return@use text
                val error = runCatching { SwoollJson.decodeFromString<ErrorEnvelope>(text).error }
                    .getOrElse { ErrorBody("http_${response.code}", "HTTP ${response.code}") }
                if (error.code == "unauthorized" && sentToken != null) onUnauthorized(sentToken)
                throw ApiException(response.code, error)
            }
        }
    }

    suspend fun upload(target: UploadTarget, body: RequestBody) {
        val request = Request.Builder().url(target.url).method(target.method, body)
            .apply { target.headers.forEach { (name, value) -> header(name, value) } }
            .build()
        withContext(Dispatchers.IO) {
            client.newCall(request).await().use {
                if (!it.isSuccessful) throw IOException("Upload failed with HTTP ${it.code}")
            }
        }
    }
}

suspend fun Call.await(): Response = suspendCancellableCoroutine { continuation ->
    continuation.invokeOnCancellation { cancel() }
    enqueue(object : Callback {
        override fun onFailure(call: Call, e: IOException) {
            if (!continuation.isCancelled) continuation.resumeWithException(e)
        }

        override fun onResponse(call: Call, response: Response) {
            continuation.resume(response) { _, value, _ -> value.close() }
        }
    })
}
