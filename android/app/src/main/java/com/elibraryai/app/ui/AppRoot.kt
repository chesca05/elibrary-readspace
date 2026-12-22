package com.elibraryai.app.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController

// Clears the back stack so Back cannot return to a screen that no longer applies (e.g. after logout).
private fun NavController.goClearing(route: String) {
    navigate(route) { popUpTo(graph.id) { inclusive = true } }
}

// Screens: splash -> welcome -> login / register -> dashboard (which has its own Home / Explore / My Library / Profile).
@Composable
fun AppRoot(vm: AppViewModel = viewModel()) {
    val nav = rememberNavController()
    val session by vm.session.collectAsState()
    val ready by vm.ready.collectAsState()
    val backEntry by nav.currentBackStackEntryAsState()
    val route = backEntry?.destination?.route

    // Route guard: if the session ends while on the dashboard (logout, exit guest, expired), leave it.
    LaunchedEffect(session, route) {
        if (session == null && route == "dashboard") {
            nav.goClearing(if (vm.hasFlash()) "login" else "welcome")
        }
    }

    NavHost(navController = nav, startDestination = "splash") {
        composable("splash") {
            SplashScreen(ready = ready) {
                nav.goClearing(if (vm.session.value != null) "dashboard" else "welcome")
            }
        }
        composable("welcome") {
            WelcomeScreen(
                vm = vm,
                onSignIn = { nav.navigate("login") },
                onCreate = { nav.navigate("register") },
                onGuestStarted = { nav.goClearing("dashboard") },
            )
        }
        composable("login") {
            LoginScreen(vm = vm, onRegister = { nav.navigate("register") }, onSuccess = { nav.goClearing("dashboard") })
        }
        composable("register") {
            RegisterScreen(
                vm = vm,
                onLogin = { nav.navigate("login") },
                onRegistered = { nav.navigate("login") { popUpTo("welcome") } },
            )
        }
        composable("dashboard") { DashboardScreen(vm) }
    }
}
