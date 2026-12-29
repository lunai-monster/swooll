package app.swooll.core

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import okhttp3.RequestBody

fun body(vararg fields: Pair<String, Any?>): JsonObject = buildJsonObject {
    fields.forEach { (name, value) ->
        when (value) {
            null -> Unit
            is JsonNull -> put(name, value)
            is String -> put(name, JsonPrimitive(value))
            is Number -> put(name, JsonPrimitive(value))
            is Boolean -> put(name, JsonPrimitive(value))
            is List<*> -> put(name, JsonArray(value.map { JsonPrimitive(it as String) }))
            else -> error("Unsupported value for $name")
        }
    }
}

class SwoollApi(private val http: Http) {
    suspend fun register(username: String, name: String, email: String, password: String, unitSystem: String, birthDate: String) =
        one<SessionGrant>(
            "POST", "auth/register",
            body("username" to username, "name" to name, "email" to email, "password" to password, "unit_system" to unitSystem, "birth_date" to birthDate, "accept_terms" to true),
        )

    suspend fun legal() = one<Legal>("GET", "legal")
    suspend fun requestExport(password: String) = one<Export>("POST", "me/export", body("current_password" to password))
    suspend fun export() = one<Export>("GET", "me/export")

    suspend fun login(login: String, password: String) =
        one<SessionGrant>("POST", "auth/login", body("login" to login, "password" to password))

    suspend fun logout() = none("DELETE", "auth/session")
    suspend fun requestPasswordReset(email: String) = none("POST", "auth/password/code", body("email" to email))
    suspend fun resetPassword(email: String, code: String, password: String) =
        none("PUT", "auth/password", body("email" to email, "code" to code, "password" to password))

    suspend fun me() = one<Account>("GET", "me")
    suspend fun updateMe(fields: JsonObject) = one<Account>("PATCH", "me", fields)
    suspend fun requestEmailCode() = none("POST", "me/email/code")
    suspend fun confirmEmail(code: String) = one<Account>("PUT", "me/email/confirmation", body("code" to code))
    suspend fun deleteAccount(password: String) = none("DELETE", "me", body("password" to password))
    suspend fun blocked(cursor: String?) = page<User>("me/blocks", "cursor" to cursor)

    suspend fun searchUsers(query: String, cursor: String? = null) = page<User>("users", "q" to query, "cursor" to cursor)
    suspend fun profile(username: String) = one<Profile>("GET", "users/$username")
    suspend fun userPosts(username: String, cursor: String?) = page<Post>("users/$username/posts", "cursor" to cursor)
    suspend fun records(username: String) = one<List<WorkoutSet>>("GET", "users/$username/records")
    suspend fun setFollowing(username: String, following: Boolean) =
        none(if (following) "PUT" else "DELETE", "users/$username/follow")

    suspend fun setBlocked(username: String, blocked: Boolean) =
        none(if (blocked) "PUT" else "DELETE", "users/$username/block")

    suspend fun report(kind: String, id: String, reason: String) =
        none("POST", "reports", body("target_kind" to kind, "target_id" to id, "reason" to reason))

    suspend fun feed(cursor: String?) = page<Post>("feed", "cursor" to cursor)
    suspend fun explore(cursor: String?) = page<Post>("explore", "cursor" to cursor)
    suspend fun post(id: String) = one<Post>("GET", "posts/$id")
    suspend fun createPost(text: String, visibility: String, mediaIds: List<String>, workoutId: String?) =
        one<Post>(
            "POST", "posts",
            body("body" to text.ifBlank { null }, "visibility" to visibility, "media_ids" to mediaIds, "workout_id" to workoutId),
        )

    suspend fun deletePost(id: String) = none("DELETE", "posts/$id")
    suspend fun setRespect(id: String, respected: Boolean) =
        one<RespectState>(if (respected) "PUT" else "DELETE", "posts/$id/respect")

    suspend fun comments(id: String, cursor: String?) = page<Comment>("posts/$id/comments", "cursor" to cursor)
    suspend fun createComment(id: String, text: String) = one<Comment>("POST", "posts/$id/comments", body("body" to text))
    suspend fun deleteComment(id: String) = none("DELETE", "comments/$id")

    suspend fun createUpload(contentType: String, byteSize: Long) =
        one<UploadGrant>("POST", "media", body("content_type" to contentType, "byte_size" to byteSize))

    suspend fun upload(target: UploadTarget, content: RequestBody) = http.upload(target, content)
    suspend fun completeUpload(id: String) = one<Media>("POST", "media/$id/complete")
    suspend fun media(id: String) = one<Media>("GET", "media/$id")

    suspend fun exercises() = one<List<Exercise>>("GET", "exercises")
    suspend fun liveWorkouts() = one<List<Workout>>("GET", "live")
    suspend fun startWorkout(title: String, visibility: String) =
        one<Workout>("POST", "workouts", body("title" to title, "visibility" to visibility))

    suspend fun workout(id: String) = one<Workout>("GET", "workouts/$id")
    suspend fun finishWorkout(id: String) = one<Workout>("POST", "workouts/$id/finish")
    suspend fun deleteWorkout(id: String) = none("DELETE", "workouts/$id")
    suspend fun addSet(
        workoutId: String, exerciseId: String, weight: Double, unit: WeightUnit, reps: Int, clientId: String,
    ) = one<WorkoutSet>(
        "POST", "workouts/$workoutId/sets",
        body(
            "exercise_id" to exerciseId,
            (if (unit == WeightUnit.Lb) "weight_lb" else "weight_kg") to weight,
            "reps" to reps,
            "client_id" to clientId,
        ),
    )

    suspend fun deleteSet(workoutId: String, id: String) = none("DELETE", "workouts/$workoutId/sets/$id")

    suspend fun gyms(query: String, cursor: String? = null) = page<Gym>("gyms", "q" to query, "cursor" to cursor)
    suspend fun createGym(name: String, city: String, region: String, country: String) =
        one<Gym>("POST", "gyms", body("name" to name, "city" to city, "region" to region.ifBlank { null }, "country" to country))

    suspend fun checkIn(gymId: String, visibility: String) =
        one<Checkin>("POST", "gyms/$gymId/checkins", body("visibility" to visibility))

    suspend fun checkOut() = none("DELETE", "me/checkin")

    suspend fun conversations(cursor: String?) = page<Conversation>("conversations", "cursor" to cursor)
    suspend fun openConversation(usernames: List<String>, title: String? = null) =
        one<Conversation>("POST", "conversations", body("usernames" to usernames, "title" to title))

    suspend fun messages(id: String, cursor: String?) = page<Message>("conversations/$id/messages", "cursor" to cursor)
    suspend fun sendMessage(id: String, text: String, clientId: String) =
        one<Message>("POST", "conversations/$id/messages", body("body" to text, "client_id" to clientId))

    suspend fun deleteMessage(id: String) = none("DELETE", "messages/$id")

    suspend fun markRead(id: String, messageId: String) =
        none("PUT", "conversations/$id/read", body("message_id" to messageId))

    suspend fun notifications(cursor: String?) = page<Notification>("notifications", "cursor" to cursor)
    suspend fun readNotifications() = none("POST", "notifications/read")

    private suspend inline fun <reified T> one(method: String, path: String, body: JsonObject? = null): T =
        SwoollJson.decodeFromString<Envelope<T>>(http.send(method, path, body)).data

    private suspend inline fun <reified T> page(path: String, vararg query: Pair<String, String?>): Page<T> =
        SwoollJson.decodeFromString(http.send("GET", path, query = query.toMap()))

    private suspend fun none(method: String, path: String, body: JsonObject? = null) {
        http.send(method, path, body)
    }
}
