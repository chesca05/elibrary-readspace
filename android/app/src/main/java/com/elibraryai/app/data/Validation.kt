package com.elibraryai.app.data

// Same rules and messages as the website (the backend repeats these checks).
private val EMAIL_RE = Regex("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")

fun validateRegister(fullName: String, email: String, password: String, confirm: String): Map<String, String> {
    val e = mutableMapOf<String, String>()
    if (fullName.isBlank()) e["fullName"] = "Full name is required."
    else if (fullName.trim().length < 2) e["fullName"] = "Full name must be at least 2 characters."
    if (email.isBlank()) e["email"] = "Email address is required."
    else if (!EMAIL_RE.matches(email.trim())) e["email"] = "Please enter a valid email address."
    if (password.isEmpty()) e["password"] = "Password is required."
    else if (password.length < 8) e["password"] = "Password must be at least 8 characters."
    if (confirm.isEmpty()) e["confirmPassword"] = "Please confirm your password."
    else if (password != confirm) e["confirmPassword"] = "Passwords do not match."
    return e
}

fun validateLogin(email: String, password: String): Map<String, String> {
    val e = mutableMapOf<String, String>()
    if (email.isBlank()) e["email"] = "Email address is required."
    else if (!EMAIL_RE.matches(email.trim())) e["email"] = "Please enter a valid email address."
    if (password.isEmpty()) e["password"] = "Password is required."
    return e
}
