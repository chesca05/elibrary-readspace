package com.elibraryai.app.data

import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path

// One function per backend endpoint. Same endpoints the website calls.
interface ApiService {
    @POST("api/auth/register")
    suspend fun register(@Body body: RegisterRequest): RegisterResponse

    @POST("api/auth/login")
    suspend fun login(@Body body: LoginRequest): LoginResponse

    @POST("api/auth/guest")
    suspend fun guest(): LoginResponse

    @POST("api/auth/logout")
    suspend fun logout(@Header("Authorization") bearer: String): MessageResponse

    @GET("api/users/me")
    suspend fun me(@Header("Authorization") bearer: String): MeResponse

    @GET("api/books")
    suspend fun books(@Header("Authorization") bearer: String): BooksResponse

    @GET("api/library")
    suspend fun library(@Header("Authorization") bearer: String): LibraryResponse

    @POST("api/library")
    suspend fun saveLibrary(@Header("Authorization") bearer: String, @Body body: SaveLibraryRequest): MessageResponse

    @PATCH("api/library/{id}")
    suspend fun setFavorite(@Header("Authorization") bearer: String, @Path("id") id: Int, @Body body: FavoriteRequest): MessageResponse

    @DELETE("api/library/{id}")
    suspend fun removeLibrary(@Header("Authorization") bearer: String, @Path("id") id: Int): MessageResponse

    @GET("api/downloads/status")
    suspend fun downloadStatus(@Header("Authorization") bearer: String): DownloadStatus

    @POST("api/downloads/{id}")
    suspend fun downloadBook(@Header("Authorization") bearer: String, @Path("id") id: Int): DownloadResponse

    @POST("api/ai/chat")
    suspend fun aiChat(@Header("Authorization") bearer: String, @Body body: ChatRequest): ChatResponse

    @POST("api/ai/actions/{id}/confirm")
    suspend fun aiConfirm(@Header("Authorization") bearer: String, @Path("id") id: String): MessageResponse
}
