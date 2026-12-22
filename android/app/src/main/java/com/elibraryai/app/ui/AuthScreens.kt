@file:OptIn(ExperimentalMaterial3Api::class)

package com.elibraryai.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.elibraryai.app.data.ApiResult
import com.elibraryai.app.data.validateLogin
import com.elibraryai.app.data.validateRegister
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// 1) Splash: shown for at least 1.2 s while the saved login is checked.
@Composable
fun SplashScreen(ready: Boolean, onFinished: () -> Unit) {
    var minTimePassed by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        delay(1200)
        minTimePassed = true
    }
    LaunchedEffect(ready, minTimePassed) {
        if (ready && minTimePassed) onFinished()
    }
    Box(modifier = Modifier.fillMaxSize().background(Brand.Primary), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("📚", fontSize = 64.sp)
            Spacer(Modifier.height(8.dp))
            Text("ReadSpace", style = MaterialTheme.typography.headlineLarge, color = Color.White)
            Spacer(Modifier.height(6.dp))
            Text("Your Space for Endless Learning.", color = Brand.Caramel, style = MaterialTheme.typography.bodyMedium)
            Spacer(Modifier.height(24.dp))
            CircularProgressIndicator(color = Color.White)
        }
    }
}

// 2) Welcome / landing page
@Composable
fun WelcomeScreen(vm: AppViewModel, onSignIn: () -> Unit, onCreate: () -> Unit, onGuestStarted: () -> Unit) {
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Brand.Primary)
            .systemBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Text("A COZY DIGITAL LIBRARY", color = Brand.Caramel, fontSize = 13.sp, letterSpacing = 1.5.sp)
        Spacer(Modifier.height(8.dp))
        Text("ReadSpace", style = MaterialTheme.typography.headlineLarge, color = Color.White)
        Spacer(Modifier.height(6.dp))
        Text("Your Space for Endless Learning.", color = Brand.Caramel, style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(12.dp))
        Text(
            "Discover books across many categories and build your own personal library, on the web and on your Android phone. " +
                "Ask the embedded assistant for recommendations from the real catalog.",
            color = Brand.Cream, style = MaterialTheme.typography.bodyLarge,
        )
        Spacer(Modifier.height(28.dp))

        error?.let {
            Banner(it, BannerKind.Error)
            Spacer(Modifier.height(12.dp))
        }
        AppButton("Sign In", onClick = onSignIn, container = Color.White, content = Brand.Primary)
        Spacer(Modifier.height(12.dp))
        AppButton("Create Account", onClick = onCreate, container = Brand.Accent)
        Spacer(Modifier.height(12.dp))
        OutlinedButton(
            onClick = {
                scope.launch {
                    busy = true
                    error = null
                    when (val r = vm.continueAsGuest()) {
                        is ApiResult.Success -> onGuestStarted()
                        is ApiResult.Failure -> {
                            error = r.message
                            busy = false
                        }
                    }
                }
            },
            enabled = !busy,
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(2.dp, Color.White),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White, disabledContentColor = Brand.Cream.copy(alpha = 0.6f)),
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
        ) {
            Text(if (busy) "Starting…" else "Continue as Guest")
        }
    }
}

// 3) Login
@Composable
fun LoginScreen(vm: AppViewModel, onRegister: () -> Unit, onSuccess: () -> Unit) {
    val flash = remember { vm.takeFlash() } // "Account created" / "Session expired" message, shown once
    val scope = rememberCoroutineScope()
    var email by rememberSaveable { mutableStateOf(flash?.email ?: "") }
    var password by rememberSaveable { mutableStateOf("") }
    var errors by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var formError by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }

    fun submit() {
        val v = validateLogin(email, password)
        errors = v
        formError = null
        if (v.isNotEmpty()) return
        scope.launch {
            busy = true
            when (val r = vm.login(email.trim(), password)) {
                is ApiResult.Success -> onSuccess()
                is ApiResult.Failure -> {
                    formError = r.message
                    errors = r.fieldErrors
                    busy = false
                }
            }
        }
    }

    fun guest() {
        scope.launch {
            busy = true
            formError = null
            when (val r = vm.continueAsGuest()) {
                is ApiResult.Success -> onSuccess()
                is ApiResult.Failure -> {
                    formError = r.message
                    busy = false
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Brand.Background)
            .systemBarsPadding()
            .imePadding()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text("Sign in", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
        flash?.let { Banner(it.message, it.kind) }
        formError?.let { Banner(it, BannerKind.Error) }
        AppField("Email address", email, { email = it }, errors["email"], keyboardType = KeyboardType.Email)
        AppField("Password", password, { password = it }, errors["password"], imeAction = ImeAction.Done, isPassword = true)
        Spacer(Modifier.height(4.dp))
        AppButton(if (busy) "Signing in…" else "Sign In", onClick = { submit() }, busy = busy)
        TextButton(onClick = onRegister, enabled = !busy, modifier = Modifier.align(Alignment.CenterHorizontally)) {
            Text("No account? Create one")
        }
        TextButton(onClick = { guest() }, enabled = !busy, modifier = Modifier.align(Alignment.CenterHorizontally)) {
            Text("Continue as Guest")
        }
    }
}

// 4) Registration
@Composable
fun RegisterScreen(vm: AppViewModel, onLogin: () -> Unit, onRegistered: () -> Unit) {
    val scope = rememberCoroutineScope()
    var fullName by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var confirm by rememberSaveable { mutableStateOf("") }
    var errors by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var formError by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }

    fun submit() {
        val v = validateRegister(fullName, email, password, confirm)
        errors = v
        formError = null
        if (v.isNotEmpty()) return
        scope.launch {
            busy = true
            when (val r = vm.register(fullName.trim(), email.trim(), password, confirm)) {
                is ApiResult.Success -> onRegistered()
                is ApiResult.Failure -> {
                    formError = r.message
                    errors = r.fieldErrors
                    busy = false
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Brand.Background)
            .systemBarsPadding()
            .imePadding()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text("Create your account", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
        formError?.let { Banner(it, BannerKind.Error) }
        AppField("Full name", fullName, { fullName = it }, errors["fullName"])
        AppField("Email address", email, { email = it }, errors["email"], keyboardType = KeyboardType.Email)
        AppField("Password (at least 8 characters)", password, { password = it }, errors["password"], isPassword = true)
        AppField("Confirm password", confirm, { confirm = it }, errors["confirmPassword"], imeAction = ImeAction.Done, isPassword = true)
        Spacer(Modifier.height(4.dp))
        AppButton(if (busy) "Creating account…" else "Create Account", onClick = { submit() }, busy = busy, container = Brand.Accent)
        TextButton(onClick = onLogin, enabled = !busy, modifier = Modifier.align(Alignment.CenterHorizontally)) {
            Text("Already registered? Sign in")
        }
    }
}
