@file:OptIn(ExperimentalMaterial3Api::class)

package com.elibraryai.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import android.content.Intent
import android.net.Uri
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.launch
import com.elibraryai.app.data.ApiResult
import com.elibraryai.app.data.ChatMessageDto
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.elibraryai.app.data.BookDto
import com.elibraryai.app.data.Session
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

private data class Tab(val route: String, val label: String, val icon: ImageVector)

private val tabs = listOf(
    Tab("home", "Home", Icons.Default.Home),
    Tab("explore", "Explore", Icons.Default.Search),
    Tab("library", "My Library", Icons.Default.Favorite),
    Tab("assistant", "Assistant", Icons.Default.Email),
    Tab("profile", "Profile", Icons.Default.Person),
)

// 6 + 7) Dashboard with the navigation menu (bottom bar + overflow menu with Logout / Exit Guest Mode)
@Composable
fun DashboardScreen(vm: AppViewModel) {
    val session by vm.session.collectAsState()
    val s = session ?: return // the app root sends the user away when the session ends
    val inner = rememberNavController()
    val backStack by inner.currentBackStackEntryAsState()
    val current = backStack?.destination?.route
    var menuOpen by remember { mutableStateOf(false) }

    Scaffold(
        containerColor = Brand.Background,
        topBar = {
            TopAppBar(
                title = { Text("ReadSpace", fontFamily = FontFamily.SansSerif) },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Brand.Primary,
                    titleContentColor = Color.White,
                    actionIconContentColor = Color.White,
                ),
                actions = {
                    if (s.isGuest) ModeBadge("Guest Mode", Brand.GuestBg, Brand.GuestText)
                    else ModeBadge(s.fullName.ifBlank { "Signed in" }, Brand.Sage.copy(alpha = 0.35f), Color.White)
                    Box {
                        IconButton(onClick = { menuOpen = true }) { Icon(Icons.Default.MoreVert, contentDescription = "Menu") }
                        DropdownMenu(expanded = menuOpen, onDismissRequest = { menuOpen = false }) {
                            DropdownMenuItem(
                                text = { Text(if (s.isGuest) "Exit Guest Mode" else "Logout") },
                                onClick = {
                                    menuOpen = false
                                    if (s.isGuest) vm.exitGuest() else vm.logout()
                                },
                            )
                        }
                    }
                },
            )
        },
        bottomBar = {
            NavigationBar(containerColor = Brand.Espresso, contentColor = Brand.Cream) {
                tabs.forEach { tab ->
                    NavigationBarItem(
                        selected = current == tab.route,
                        onClick = {
                            inner.navigate(tab.route) {
                                popUpTo("home")
                                launchSingleTop = true
                            }
                        },
                        icon = { Icon(tab.icon, contentDescription = null) },
                        label = { Text(tab.label) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = Brand.Espresso,
                            selectedTextColor = Brand.Cream,
                            indicatorColor = Brand.Sage,
                            unselectedIconColor = Brand.Cream.copy(alpha = 0.75f),
                            unselectedTextColor = Brand.Cream.copy(alpha = 0.75f),
                        ),
                    )
                }
            }
        },
    ) { padding ->
        NavHost(navController = inner, startDestination = "home", modifier = Modifier.padding(padding)) {
            composable("home") { HomeScreen(s) { route -> inner.navigate(route) { popUpTo("home"); launchSingleTop = true } } }
            composable("explore") { ExploreScreen(vm) }
            composable("library") { LibraryScreen(vm, s) }
            composable("assistant") { AssistantScreen(vm, s) }
            composable("profile") { ProfileScreen(vm, s, onExitGuest = { vm.exitGuest() }) }
        }
    }
}

@Composable
private fun HomeTile(title: String, description: String, onClick: () -> Unit) {
    Card(
        onClick = onClick,
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = Brand.Surface),
        border = BorderStroke(1.dp, Brand.Border),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
            Text(description, style = MaterialTheme.typography.bodyMedium, color = Brand.Muted)
        }
    }
}

@Composable
fun HomeScreen(session: Session, onNavigate: (String) -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            if (session.isGuest) "Welcome, Guest" else "Welcome back, ${session.fullName}",
            style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary,
        )
        if (session.isGuest) {
            Banner(
                "You are using Guest Mode. You can browse the library without an account. " +
                    "To create an account, choose Exit Guest Mode from the ⋮ menu.",
                BannerKind.Info,
            )
        } else {
            Text("You are signed in. Here is where you can start.", color = Brand.Muted)
        }
        HomeTile("Explore Library", "Browse the shared 200-book catalog by category.") { onNavigate("explore") }
        HomeTile("My Library", "Saved titles and favorites on this account.") { onNavigate("library") }
        HomeTile("Assistant", "Ask for books from the real catalog.") { onNavigate("assistant") }
        HomeTile("Profile", if (session.isGuest) "Sign in to see your profile." else "View your account details.") { onNavigate("profile") }
        Card(
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = Brand.Caramel.copy(alpha = 0.22f)),
            border = BorderStroke(1.dp, Brand.Border),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Recommendations", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                Text(
                    "Ask the assistant for recommendations from the real catalog, or browse by category.",
                    color = Brand.Muted, style = MaterialTheme.typography.bodyMedium,
                )
            }
        }
        Card(
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = Brand.Surface),
            border = BorderStroke(1.dp, Brand.Sage),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("AI Library Assistant", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                Text(
                    "Ask for books in plain language, compare titles, get recommendations, and save a book after you confirm.",
                    color = Brand.Muted, style = MaterialTheme.typography.bodyMedium,
                )
                Button(onClick = { onNavigate("assistant") }, modifier = Modifier.fillMaxWidth()) { Text("Open Assistant") }
            }
        }
    }
}

// 8) Explore Library: search box, category chips, book cards
@Composable
fun ExploreScreen(vm: AppViewModel) {
    val state by vm.booksState.collectAsState()
    var query by rememberSaveable { mutableStateOf("") }
    var category by rememberSaveable { mutableStateOf("All") }
    var selected by remember { mutableStateOf<BookDto?>(null) }
    LaunchedEffect(Unit) { vm.loadBooks() }

    when (val st = state) {
        is BooksState.Loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
        is BooksState.Error -> Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Banner(st.message, BannerKind.Error)
            Button(onClick = { vm.loadBooks() }, modifier = Modifier.fillMaxWidth()) { Text("Try again") }
        }
        is BooksState.Ready -> {
            val q = query.trim().lowercase()
            val shown = st.data.books.filter { b ->
                (category == "All" || b.category == category) &&
                    (q.isEmpty() || b.title.orEmpty().lowercase().contains(q) || b.author.orEmpty().lowercase().contains(q) || b.category.orEmpty().lowercase().contains(q))
            }
            LazyVerticalGrid(
                columns = GridCells.Adaptive(150.dp),
                contentPadding = PaddingValues(16.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxSize(),
            ) {
                item(span = { GridItemSpan(maxLineSpan) }) {
                    Column {
                        Text("Explore Library", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
                        Text(
                            "Two hundred titles across many categories. Search by title or author, or filter by category.",
                            color = Brand.Muted, style = MaterialTheme.typography.bodyMedium,
                        )
                    }
                }
                item(span = { GridItemSpan(maxLineSpan) }) {
                    OutlinedTextField(
                        value = query, onValueChange = { query = it }, singleLine = true,
                        label = { Text("Search by title, author, or category") }, modifier = Modifier.fillMaxWidth(),
                    )
                }
                item(span = { GridItemSpan(maxLineSpan) }) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("All") + st.data.categories) { c ->
                            FilterChip(selected = c == category, onClick = { category = c }, label = { Text(c) })
                        }
                    }
                }
                item(span = { GridItemSpan(maxLineSpan) }) {
                    Text("${shown.size} ${if (shown.size == 1) "book" else "books"} shown", color = Brand.Muted)
                }
                if (shown.isEmpty()) {
                    item(span = { GridItemSpan(maxLineSpan) }) { Banner("No books match your search.", BannerKind.Info) }
                } else {
                    items(shown, key = { it.id ?: it.hashCode() }) { book ->
                        BookCard(book, onClick = { selected = book })
                    }
                }
            }
        }
    }

    selected?.let { book ->
        BookDetailDialog(vm, book) { selected = null }
    }
}

@Composable
private fun BookDetailDialog(vm: AppViewModel, book: BookDto, onClose: () -> Unit) {
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    var notice by remember { mutableStateOf<String?>(null) }
    AlertDialog(
        onDismissRequest = onClose,
        confirmButton = { TextButton(onClick = onClose) { Text("Close") } },
        dismissButton = {
            TextButton(onClick = {
                scope.launch {
                    when (val r = vm.saveBook(book.id ?: return@launch)) {
                        is ApiResult.Success -> notice = r.data
                        is ApiResult.Failure -> notice = r.message
                    }
                }
            }) { Text("Save") }
        },
        title = { Text(book.title.orEmpty()) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(listOfNotNull(book.author, book.publishedYear?.toString(), book.publisher).joinToString(" · "))
                Text(book.category.orEmpty(), color = Brand.Muted)
                if (!book.isbn.isNullOrBlank()) Text("ISBN ${book.isbn}", color = Brand.Muted)
                if (!book.description.isNullOrBlank()) Text(book.description.orEmpty())
                Text(book.licenseNote.orEmpty(), color = Brand.Muted)
                notice?.let { Text(it, color = Brand.Espresso) }
                if (book.downloadAvailable == true || !book.resourceUrl.isNullOrBlank()) {
                    AppButton("Legal download", onClick = {
                        scope.launch {
                            when (val r = vm.requestDownload(book.id ?: return@launch)) {
                                is ApiResult.Success -> {
                                    notice = "${r.data.remaining ?: 0} downloads remaining"
                                    r.data.downloadUrl?.let {
                                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(it)))
                                    }
                                }
                                is ApiResult.Failure -> notice = r.message
                            }
                        }
                    })
                }
            }
        },
    )
}

@Composable
fun LibraryScreen(vm: AppViewModel, session: Session) {
    var books by remember { mutableStateOf<List<BookDto>>(emptyList()) }
    var message by remember { mutableStateOf(if (session.isGuest) "Guests will need an account to keep a library." else "Loading…") }
    LaunchedEffect(session.token) {
        if (session.isGuest) return@LaunchedEffect
        when (val r = vm.loadLibrary()) {
            is ApiResult.Success -> {
                books = r.data
                message = if (r.data.isEmpty()) "Nothing here yet. Save a title from Explore or the assistant." else ""
            }
            is ApiResult.Failure -> message = r.message
        }
    }
    Column(
        Modifier.fillMaxSize().padding(16.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("My Library", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
        if (message.isNotBlank()) Text(message, color = Brand.Muted)
        books.forEach { BookCard(it) }
    }
}

private fun formatDate(iso: String?): String {
    if (iso == null) return "—"
    return try {
        Instant.parse(iso).atZone(ZoneId.systemDefault()).toLocalDate().format(DateTimeFormatter.ofPattern("MMMM d, yyyy"))
    } catch (e: Exception) {
        iso
    }
}

@Composable
fun ProfileScreen(vm: AppViewModel, session: Session, onExitGuest: () -> Unit) {
    Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Profile", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
        Card(
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = Brand.Surface),
            border = BorderStroke(1.dp, Brand.Border),
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (session.isGuest) {
                var remaining by remember { mutableStateOf<String>("—") }
                LaunchedEffect(session.token) {
                    when (val r = vm.usage()) {
                        is ApiResult.Success -> remaining = "${r.data.remaining ?: 0} of ${r.data.limit ?: 5}"
                        is ApiResult.Failure -> remaining = "—"
                    }
                }
                Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("You are in Guest Mode", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                    Text("Guests do not have a profile. Sign in or create an account to see yours.", color = Brand.Muted)
                    Text("Downloads remaining this session: $remaining", color = Brand.Muted)
                    AppButton("Exit Guest Mode", onClick = onExitGuest)
                }
            } else {
                Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    ProfileRow("Full name", session.fullName)
                    ProfileRow("Email", session.email ?: "—")
                    ProfileRow("Member since", formatDate(session.createdAt))
                    var remaining by remember { mutableStateOf<String>("—") }
                    LaunchedEffect(session.token) {
                        when (val r = vm.usage()) {
                            is ApiResult.Success -> remaining = "${r.data.remaining ?: 0} of ${r.data.limit ?: 10}"
                            is ApiResult.Failure -> remaining = "—"
                        }
                    }
                    ProfileRow("Downloads remaining", remaining)
                }
            }
        }
    }
}

@Composable
fun AssistantScreen(vm: AppViewModel, session: Session) {
    val scope = rememberCoroutineScope()
    var input by rememberSaveable { mutableStateOf("") }
    var log by remember { mutableStateOf("Ask for a recommendation, comparison, or details from the catalog.") }
    var busy by remember { mutableStateOf(false) }
    var pendingId by remember { mutableStateOf<String?>(null) }
    var pendingPrompt by remember { mutableStateOf<String?>(null) }
    var lastIds by remember { mutableStateOf<List<Int>>(emptyList()) }
    val history = remember { mutableListOf<ChatMessageDto>() }
    Column(
        Modifier.fillMaxSize().padding(16.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("Library Assistant", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
        Text(log, color = Brand.Muted)
        pendingPrompt?.let { prompt ->
            Text(prompt, color = Brand.Espresso)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                AppButton("Confirm save", busy = busy, onClick = {
                    val id = pendingId ?: return@AppButton
                    busy = true
                    scope.launch {
                        when (val r = vm.confirmAi(id)) {
                            is ApiResult.Success -> {
                                log = r.data
                                pendingId = null
                                pendingPrompt = null
                            }
                            is ApiResult.Failure -> log = r.message
                        }
                        busy = false
                    }
                })
            }
        }
        OutlinedTextField(
            value = input, onValueChange = { input = it }, modifier = Modifier.fillMaxWidth(),
            label = { Text("Your question") },
        )
        AppButton(if (busy) "Thinking…" else "Ask", busy = busy, onClick = {
            val text = input.trim(); if (text.isEmpty()) return@AppButton
            busy = true
            history.add(ChatMessageDto("user", text))
            scope.launch {
                when (val r = vm.chat(history.toList(), lastIds)) {
                    is ApiResult.Success -> {
                        log = r.data.reply.orEmpty()
                        r.data.reply?.let { history.add(ChatMessageDto("assistant", it)) }
                        lastIds = r.data.books.orEmpty().mapNotNull { it.id }
                        pendingId = r.data.pendingAction?.id
                        pendingPrompt = r.data.pendingAction?.prompt
                    }
                    is ApiResult.Failure -> log = r.message
                }
                busy = false
                input = ""
            }
        })
        if (session.isGuest) Text("Guests can search the catalog. Saving needs an account and a confirmation tap.", color = Brand.Muted)
    }
}

@Composable
private fun ProfileRow(label: String, value: String) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = Brand.Muted)
        Text(value, color = Brand.Text)
    }
}
