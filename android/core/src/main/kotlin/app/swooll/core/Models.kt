package app.swooll.core

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNamingStrategy

val SwoollJson = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    encodeDefaults = false
    namingStrategy = JsonNamingStrategy.SnakeCase
}

@Serializable
data class User(
    val id: String,
    val username: String,
    val name: String,
    val avatarUrl: String? = null,
)

@Serializable
data class Account(
    val id: String,
    val username: String,
    val name: String,
    val email: String,
    val emailConfirmed: Boolean = false,
    val avatarUrl: String? = null,
    val bio: String? = null,
    val locale: String? = null,
    val unitSystem: String = "metric",
    val role: String = "member",
    val birthDate: String? = null,
    val termsAccepted: Boolean = true,
) {
    val unit: WeightUnit get() = if (unitSystem == "imperial") WeightUnit.Lb else WeightUnit.Kg
}

@Serializable
data class Profile(
    val id: String,
    val username: String,
    val name: String,
    val avatarUrl: String? = null,
    val bio: String? = null,
    val followersCount: Int = 0,
    val followingCount: Int = 0,
    val followedByMe: Boolean = false,
    val followsMe: Boolean = false,
)

@Serializable
data class SessionGrant(val token: String, val user: Account)

@Serializable
data class Exercise(
    val id: String,
    val slug: String,
    val name: String,
    val muscleGroup: String,
    val equipment: String,
)

@Serializable
data class WorkoutSet(
    val id: String,
    val workoutId: String,
    val clientId: String? = null,
    val exercise: Exercise,
    val weightKg: Double,
    val weightLb: Double,
    val reps: Int,
    val rpe: Int? = null,
    val isPr: Boolean = false,
    val createdAt: String,
) {
    fun weight(unit: WeightUnit) = if (unit == WeightUnit.Lb) weightLb else weightKg
}

@Serializable
data class Workout(
    val id: String,
    val title: String,
    val visibility: String,
    val startedAt: String,
    val finishedAt: String? = null,
    val live: Boolean = false,
    val user: User,
    val sets: List<WorkoutSet> = emptyList(),
    val volumeKg: Double = 0.0,
    val volumeLb: Double = 0.0,
) {
    fun volume(unit: WeightUnit) = if (unit == WeightUnit.Lb) volumeLb else volumeKg

    fun adding(set: WorkoutSet): Workout =
        if (sets.any { it.id == set.id }) this else withSets(sets + set)

    fun removing(id: String): Workout = withSets(sets.filterNot { it.id == id })

    private fun withSets(next: List<WorkoutSet>) = copy(
        sets = next,
        volumeKg = next.sumOf { it.weightKg * it.reps },
        volumeLb = next.sumOf { it.weightLb * it.reps },
    )
}

@Serializable
data class Media(
    val id: String,
    val kind: String,
    val status: String,
    val alt: String? = null,
    val width: Int? = null,
    val height: Int? = null,
    val durationMs: Int? = null,
    val failure: String? = null,
    val url: String? = null,
    val thumbnailUrl: String? = null,
)

@Serializable
data class UploadTarget(val method: String, val url: String, val headers: Map<String, String> = emptyMap())

@Serializable
data class UploadGrant(val media: Media, val upload: UploadTarget)

@Serializable
data class Post(
    val id: String,
    val body: String? = null,
    val visibility: String,
    val user: User,
    val workout: Workout? = null,
    val media: List<Media> = emptyList(),
    val respectsCount: Int = 0,
    val commentsCount: Int = 0,
    val respectedByMe: Boolean = false,
    val createdAt: String,
)

@Serializable
data class RespectState(val respectsCount: Int, val respectedByMe: Boolean)

@Serializable
data class Comment(
    val id: String,
    val postId: String,
    val body: String,
    val user: User,
    val createdAt: String,
)

@Serializable
data class Gym(
    val id: String,
    val name: String,
    val city: String,
    val region: String? = null,
    val country: String,
    val activeCount: Int = 0,
)

@Serializable
data class Checkin(
    val id: String,
    val visibility: String,
    val user: User,
    val gym: Gym,
    val createdAt: String,
    val expiresAt: String,
)

@Serializable
data class Participant(
    val id: String,
    val username: String,
    val name: String,
    val avatarUrl: String? = null,
    val lastReadMessageId: String? = null,
)

@Serializable
data class Message(
    val id: String,
    val conversationId: String,
    val clientId: String? = null,
    val body: String = "",
    val media: List<Media> = emptyList(),
    val user: User,
    val createdAt: String,
)

@Serializable
data class Export(val id: String, val status: String, val expiresAt: String, val url: String? = null)

@Serializable
data class Legal(val minAge: Int, val termsVersion: String, val termsUrl: String? = null, val privacyUrl: String? = null)

@Serializable
data class Conversation(
    val id: String,
    val kind: String,
    val title: String? = null,
    val participants: List<Participant> = emptyList(),
    val lastMessage: Message? = null,
    val unreadCount: Int = 0,
    val createdAt: String,
) {
    fun others(myId: String) = participants.filterNot { it.id == myId }
    fun titleFor(myId: String) = title ?: others(myId).joinToString { it.name }
}

@Serializable
data class Notification(
    val id: String,
    val kind: String,
    val actor: User,
    val postId: String? = null,
    val commentId: String? = null,
    val readAt: String? = null,
    val createdAt: String,
)

@Serializable
data class PageMeta(val nextCursor: String? = null)

@Serializable
data class Page<T>(val data: List<T>, val meta: PageMeta = PageMeta())

@Serializable
data class Envelope<T>(val data: T)

@Serializable
data class FieldError(val code: String, val message: String)

@Serializable
data class ErrorBody(
    val code: String,
    val message: String,
    val fields: Map<String, List<FieldError>> = emptyMap(),
)

@Serializable
data class ErrorEnvelope(val error: ErrorBody)

class ApiException(val status: Int, val error: ErrorBody) : Exception(error.message) {
    val code: String get() = error.code
    fun field(name: String): String? = error.fields[name]?.firstOrNull()?.message
}
