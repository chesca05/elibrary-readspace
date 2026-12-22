package com.elibraryai.app.data

import com.google.gson.Gson
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import retrofit2.HttpException
import java.io.IOException
import kotlin.coroutines.cancellation.CancellationException

// Every network call returns either Success or Failure, so screens never deal with raw exceptions.
sealed class ApiResult<out T> {
    data class Success<T>(val data: T) : ApiResult<T>()
    data class Failure(
        val message: String,
        val status: Int = 0, // 0 = could not reach the server
        val fieldErrors: Map<String, String> = emptyMap(),
    ) : ApiResult<Nothing>()
}

private val gson = Gson()

suspend fun <T> safeCall(block: suspend () -> T): ApiResult<T> = withContext(Dispatchers.IO) {
    try {
        ApiResult.Success(block())
    } catch (e: CancellationException) {
        throw e
    } catch (e: HttpException) {
        // The server answered with an error: read its message.
        val raw = try { e.response()?.errorBody()?.string() } catch (ex: Exception) { null }
        val err = try { gson.fromJson(raw, ErrorEnvelope::class.java)?.error } catch (ex: Exception) { null }
        ApiResult.Failure(
            message = err?.message ?: "Something went wrong. Please try again.",
            status = e.code(),
            fieldErrors = err?.details ?: emptyMap(),
        )
    } catch (e: IOException) {
        ApiResult.Failure("Cannot reach the server. Check your internet connection and try again.")
    } catch (e: Exception) {
        ApiResult.Failure("Something went wrong. Please try again.")
    }
}
