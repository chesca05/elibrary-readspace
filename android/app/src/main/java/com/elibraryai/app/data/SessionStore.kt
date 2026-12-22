package com.elibraryai.app.data

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.sessionDataStore by preferencesDataStore(name = "elibrary_session")

// Remembers the login on the phone (app-private storage) so the user stays signed in after closing the app.
class SessionStore(context: Context) {
    private val ds = context.applicationContext.sessionDataStore

    private object Keys {
        val TOKEN = stringPreferencesKey("token")
        val MODE = stringPreferencesKey("mode")
        val NAME = stringPreferencesKey("name")
        val EMAIL = stringPreferencesKey("email")
        val CREATED = stringPreferencesKey("created")
    }

    val session: Flow<Session?> = ds.data.map { p ->
        val token = p[Keys.TOKEN]
        val mode = p[Keys.MODE]
        if (token == null || mode == null) null
        else Session(token, mode, p[Keys.NAME] ?: "", p[Keys.EMAIL], p[Keys.CREATED])
    }

    suspend fun save(s: Session) {
        ds.edit { p ->
            p[Keys.TOKEN] = s.token
            p[Keys.MODE] = s.mode
            p[Keys.NAME] = s.fullName
            if (s.email != null) p[Keys.EMAIL] = s.email else p.remove(Keys.EMAIL)
            if (s.createdAt != null) p[Keys.CREATED] = s.createdAt else p.remove(Keys.CREATED)
        }
    }

    suspend fun clear() {
        ds.edit { it.clear() }
    }
}
