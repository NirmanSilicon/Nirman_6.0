package com.vidyanova.ai.data.network

import android.content.Context
import android.content.SharedPreferences

object AuthTokenStore {
    private const val PREFERENCES_NAME = "vidyanova_auth"
    private const val TOKEN_KEY = "jwt"

    @Volatile
    private var preferences: SharedPreferences? = null

    fun initialize(context: Context) {
        preferences = context.applicationContext.getSharedPreferences(
            PREFERENCES_NAME,
            Context.MODE_PRIVATE
        )
    }

    fun getToken(): String? =
        preferences?.getString(TOKEN_KEY, null)

    fun saveToken(token: String) {
        if (token.isNotBlank()) {
            preferences?.edit()?.putString(TOKEN_KEY, token)?.apply()
        }
    }

    fun clearToken() {
        preferences?.edit()?.remove(TOKEN_KEY)?.apply()
    }
}
