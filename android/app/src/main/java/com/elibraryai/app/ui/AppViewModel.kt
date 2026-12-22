package com.elibraryai.app.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.elibraryai.app.data.ApiResult
import com.elibraryai.app.data.BooksData
import com.elibraryai.app.data.Network
import com.elibraryai.app.data.Repository
import com.elibraryai.app.data.Session
import com.elibraryai.app.data.SessionStore
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

// One-time message shown on the Login screen (e.g. "Account created" or "Session expired").
data class Flash(val message: String, val email: String? = null, val kind: BannerKind = BannerKind.Success)

sealed class BooksState {
    object Loading : BooksState()
    data class Ready(val data: BooksData) : BooksState()
    data class Error(val message: String) : BooksState()
}

// Holds the current session and talks to the backend. Shared by every screen.
class AppViewModel(app: Application) : AndroidViewModel(app) {
    private val store = SessionStore(app)
    private val repo = Repository(Network.api)

    private val _session = MutableStateFlow<Session?>(null)
    val session: StateFlow<Session?> = _session.asStateFlow()

    // false until the saved login has been read and checked with the server
    private val _ready = MutableStateFlow(false)
    val ready: StateFlow<Boolean> = _ready.asStateFlow()

    private val _books = MutableStateFlow<BooksState>(BooksState.Loading)
    val booksState: StateFlow<BooksState> = _books.asStateFlow()

    private var flash: Flash? = null

    init {
        viewModelScope.launch {
            val saved = store.session.first()
            _session.value = saved
            if (saved != null && !saved.isGuest) {
                // Check the saved login is still valid. If the server is unreachable, keep it.
                when (val r = repo.me(saved.token)) {
                    is ApiResult.Success -> {
                        val updated = saved.copy(
                            fullName = r.data.fullName ?: saved.fullName,
                            email = r.data.email ?: saved.email,
                            createdAt = r.data.createdAt ?: saved.createdAt,
                        )
                        _session.value = updated
                        store.save(updated)
                    }
                    is ApiResult.Failure -> if (r.status == 401) {
                        _session.value = null
                        store.clear()
                    }
                }
            }
            _ready.value = true
        }
    }

    // Runs in the ViewModel scope so work is not cancelled when a screen closes.
    private suspend fun <T> inVm(block: suspend () -> T): T = viewModelScope.async { block() }.await()

    private suspend fun setSession(s: Session) {
        _session.value = s
        store.save(s)
    }

    suspend fun login(email: String, password: String): ApiResult<Unit> = inVm {
        when (val r = repo.login(email, password)) {
            is ApiResult.Success -> {
                setSession(r.data)
                ApiResult.Success(Unit)
            }
            is ApiResult.Failure -> r
        }
    }

    suspend fun continueAsGuest(): ApiResult<Unit> = inVm {
        when (val r = repo.guest()) {
            is ApiResult.Success -> {
                setSession(r.data)
                ApiResult.Success(Unit)
            }
            is ApiResult.Failure -> r
        }
    }

    suspend fun register(fullName: String, email: String, password: String, confirm: String): ApiResult<Unit> = inVm {
        when (val r = repo.register(fullName, email, password, confirm)) {
            is ApiResult.Success -> {
                flash = Flash("Account created successfully. Please sign in.", email)
                ApiResult.Success(Unit)
            }
            is ApiResult.Failure -> r
        }
    }

    fun logout() {
        val token = _session.value?.token
        _session.value = null // sign out on the phone first so the UI never gets stuck
        viewModelScope.launch {
            store.clear()
            if (token != null) repo.logout(token) // also ends the session on the server (best effort)
        }
    }

    fun exitGuest() {
        _session.value = null
        viewModelScope.launch { store.clear() }
    }

    private fun expireSession() {
        flash = Flash("Your session has expired. Please sign in again.", null, BannerKind.Info)
        _session.value = null
        viewModelScope.launch { store.clear() }
    }

    fun hasFlash(): Boolean = flash != null
    fun takeFlash(): Flash? = flash.also { flash = null }

    suspend fun saveBook(bookId: Int): ApiResult<String> = inVm {
        val token = _session.value?.token ?: return@inVm ApiResult.Failure("Please sign in.")
        when (val r = repo.saveLibrary(token, bookId)) {
            is ApiResult.Success -> ApiResult.Success(r.data.message ?: "Saved.")
            is ApiResult.Failure -> r
        }
    }

    suspend fun requestDownload(bookId: Int): ApiResult<com.elibraryai.app.data.DownloadResponse> = inVm {
        val token = _session.value?.token ?: return@inVm ApiResult.Failure("Please sign in.")
        repo.downloadBook(token, bookId)
    }

    suspend fun chat(messages: List<com.elibraryai.app.data.ChatMessageDto>, lastIds: List<Int>): ApiResult<com.elibraryai.app.data.ChatResponse> = inVm {
        val token = _session.value?.token ?: return@inVm ApiResult.Failure("Please sign in.")
        repo.aiChat(token, messages, lastIds)
    }

    suspend fun confirmAi(id: String): ApiResult<String> = inVm {
        val token = _session.value?.token ?: return@inVm ApiResult.Failure("Please sign in.")
        when (val r = repo.aiConfirm(token, id)) {
            is ApiResult.Success -> ApiResult.Success(r.data.message ?: "Saved.")
            is ApiResult.Failure -> r
        }
    }

    suspend fun loadLibrary(): ApiResult<List<com.elibraryai.app.data.BookDto>> = inVm {
        val token = _session.value?.token ?: return@inVm ApiResult.Failure("Please sign in.")
        repo.library(token)
    }

    suspend fun usage(): ApiResult<com.elibraryai.app.data.DownloadStatus> = inVm {
        val token = _session.value?.token ?: return@inVm ApiResult.Failure("Please sign in.")
        repo.downloadStatus(token)
    }

    fun loadBooks() {
        val s = _session.value ?: return
        _books.value = BooksState.Loading
        viewModelScope.launch {
            when (val r = repo.books(s.token)) {
                is ApiResult.Success -> _books.value = BooksState.Ready(r.data)
                is ApiResult.Failure ->
                    if (r.status == 401) expireSession() else _books.value = BooksState.Error(r.message)
            }
        }
    }
}
