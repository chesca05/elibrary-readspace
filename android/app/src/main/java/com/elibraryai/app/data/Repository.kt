package com.elibraryai.app.data

// Thin layer between the screens/ViewModel and the API.
class Repository(private val api: ApiService) {
    private fun bearer(token: String) = "Bearer $token"

    suspend fun register(fullName: String, email: String, password: String, confirm: String): ApiResult<RegisterResponse> =
        safeCall { api.register(RegisterRequest(fullName, email, password, confirm)) }

    suspend fun login(email: String, password: String): ApiResult<Session> =
        when (val r = safeCall { api.login(LoginRequest(email, password)) }) {
            is ApiResult.Success -> toSession(r.data, "user")
            is ApiResult.Failure -> r
        }

    suspend fun guest(): ApiResult<Session> =
        when (val r = safeCall { api.guest() }) {
            is ApiResult.Success -> toSession(r.data, "guest")
            is ApiResult.Failure -> r
        }

    suspend fun logout(token: String): ApiResult<MessageResponse> = safeCall { api.logout(bearer(token)) }

    suspend fun me(token: String): ApiResult<UserDto> =
        when (val r = safeCall { api.me(bearer(token)) }) {
            is ApiResult.Success -> r.data.user?.let { ApiResult.Success(it) }
                ?: ApiResult.Failure("Unexpected response from the server.")
            is ApiResult.Failure -> r
        }

    suspend fun books(token: String): ApiResult<BooksData> =
        when (val r = safeCall { api.books(bearer(token)) }) {
            is ApiResult.Success -> ApiResult.Success(BooksData(r.data.books.orEmpty(), r.data.categories.orEmpty()))
            is ApiResult.Failure -> r
        }

    suspend fun library(token: String): ApiResult<List<BookDto>> =
        when (val r = safeCall { api.library(bearer(token)) }) {
            is ApiResult.Success -> ApiResult.Success(r.data.books.orEmpty())
            is ApiResult.Failure -> r
        }

    suspend fun saveLibrary(token: String, bookId: Int): ApiResult<MessageResponse> =
        safeCall { api.saveLibrary(bearer(token), SaveLibraryRequest(bookId)) }

    suspend fun downloadStatus(token: String): ApiResult<DownloadStatus> = safeCall { api.downloadStatus(bearer(token)) }

    suspend fun downloadBook(token: String, bookId: Int): ApiResult<DownloadResponse> =
        safeCall { api.downloadBook(bearer(token), bookId) }

    suspend fun aiChat(token: String, messages: List<ChatMessageDto>, lastBookIds: List<Int>): ApiResult<ChatResponse> =
        safeCall { api.aiChat(bearer(token), ChatRequest(messages, lastBookIds)) }

    suspend fun aiConfirm(token: String, id: String): ApiResult<MessageResponse> =
        safeCall { api.aiConfirm(bearer(token), id) }

    private fun toSession(r: LoginResponse, expectedMode: String): ApiResult<Session> {
        val token = r.token ?: return ApiResult.Failure("Unexpected response from the server.")
        return ApiResult.Success(
            Session(
                token = token,
                mode = expectedMode,
                fullName = r.user?.fullName ?: if (expectedMode == "guest") "Guest" else "",
                email = r.user?.email,
                createdAt = r.user?.createdAt,
            )
        )
    }
}
