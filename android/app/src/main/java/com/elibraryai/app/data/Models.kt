package com.elibraryai.app.data

// These classes match the JSON sent by the shared backend (the same API the website uses).
// Fields are nullable with defaults so a missing field never crashes the app.

data class UserDto(
    val id: Int? = null,
    val fullName: String? = null,
    val email: String? = null,
    val createdAt: String? = null,
    val role: String? = null,
)

data class RegisterRequest(val fullName: String, val email: String, val password: String, val confirmPassword: String)
data class LoginRequest(val email: String, val password: String)

data class RegisterResponse(val message: String? = null, val user: UserDto? = null)
data class LoginResponse(val token: String? = null, val mode: String? = null, val user: UserDto? = null)
data class MeResponse(val user: UserDto? = null)
data class MessageResponse(val message: String? = null)

data class BookDto(
    val id: Int? = null,
    val title: String? = null,
    val author: String? = null,
    val category: String? = null,
    val description: String? = null,
    val coverUrl: String? = null,
    val resourceUrl: String? = null,
    val publishedYear: Int? = null,
    val publisher: String? = null,
    val isbn: String? = null,
    val licenseNote: String? = null,
    val downloadAvailable: Boolean? = null,
    val favorite: Boolean? = null,
)
data class BooksResponse(val books: List<BookDto>? = null, val categories: List<String>? = null)
data class LibraryResponse(val books: List<BookDto>? = null)
data class SaveLibraryRequest(val bookId: Int, val favorite: Boolean? = null)
data class FavoriteRequest(val favorite: Boolean)
data class DownloadStatus(val used: Int? = null, val limit: Int? = null, val remaining: Int? = null, val role: String? = null)
data class DownloadResponse(
    val downloadUrl: String? = null,
    val title: String? = null,
    val licenseNote: String? = null,
    val remaining: Int? = null,
    val limit: Int? = null,
)
data class ChatMessageDto(val role: String, val content: String)
data class ChatRequest(val messages: List<ChatMessageDto>, val lastBookIds: List<Int>? = null)
data class PendingActionDto(val id: String? = null, val type: String? = null, val prompt: String? = null, val book: BookDto? = null)
data class ChatResponse(
    val reply: String? = null,
    val books: List<BookDto>? = null,
    val pendingAction: PendingActionDto? = null,
    val toolsUsed: List<String>? = null,
)
data class BooksData(val books: List<BookDto>, val categories: List<String>)

// Error format from the backend: { "error": { "code", "message", "details": { field: message } } }
data class ErrorBody(val code: String? = null, val message: String? = null, val details: Map<String, String>? = null)
data class ErrorEnvelope(val error: ErrorBody? = null)

// What the app remembers about the current login or guest session.
data class Session(
    val token: String,
    val mode: String, // "user" or "guest"
    val fullName: String,
    val email: String?,
    val createdAt: String?,
) {
    val isGuest: Boolean get() = mode == "guest"
}
