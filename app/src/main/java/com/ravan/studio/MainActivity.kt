package com.ravan.studio

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.ContentCut
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.FileDownload
import androidx.compose.material.icons.filled.Movie
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Redo
import androidx.compose.material.icons.filled.Undo
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.launch
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import androidx.media3.transformer.Composition
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.Transformer
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.ravan.studio.data.ProjectEntity
import com.ravan.studio.editor.Clip
import com.ravan.studio.editor.StudioViewModel
import com.ravan.studio.ui.theme.RavanTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.util.Locale
import kotlin.math.max

private val Vazir = FontFamily(Font(R.font.vazirmatn))
private val Mint = Color(0xFFB7F36B)
private val Muted = Color(0xFF969DB0)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.rgb(9, 11, 18)
        window.navigationBarColor = android.graphics.Color.rgb(9, 11, 18)
        setContent {
            RavanTheme {
                CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Box(Modifier.fillMaxSize().background(Color(0xFF090B12)).windowInsetsPadding(WindowInsets.safeDrawing)) { StudioApp() }
                }
            }
        }
    }
}

@Composable
private fun StudioApp(vm: StudioViewModel = viewModel()) {
    val nav = rememberNavController()
    val projects by vm.projects.collectAsState(initial = emptyList())
    NavHost(navController = nav, startDestination = "home") {
        composable("home") { HomeScreen(projects, { vm.createProject(); nav.navigate("editor") }, { id -> vm.openProject(id); nav.navigate("editor") }, { id -> vm.deleteProject(id) }) }
        composable("editor") { EditorScreen(vm) { vm.closeProject(); nav.popBackStack() } }
    }
}

@Composable
private fun HomeScreen(projects: List<ProjectEntity>, create: () -> Unit, open: (String) -> Unit, delete: (String) -> Unit) {
    var showDelete by remember { mutableStateOf<String?>(null) }
    Column(Modifier.fillMaxSize().background(Color(0xFF090B12)).padding(horizontal = 22.dp)) {
        Spacer(Modifier.height(28.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(46.dp).clip(RoundedCornerShape(15.dp)).background(Mint), contentAlignment = Alignment.Center) {
                Text("ر", fontFamily = Vazir, color = Color(0xFF15200A), fontSize = 30.sp, fontWeight = FontWeight.Black)
            }
            Spacer(Modifier.width(12.dp))
            Column { Text("روان", fontFamily = Vazir, fontWeight = FontWeight.Bold, fontSize = 24.sp); Text("استودیو تدوین", fontFamily = Vazir, color = Muted, fontSize = 12.sp) }
            Spacer(Modifier.weight(1f))
            Surface(shape = CircleShape, color = Color(0xFF171C29)) { Text("آفلاین", fontFamily = Vazir, color = Mint, fontSize = 11.sp, modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)) }
        }
        Spacer(Modifier.height(34.dp))
        Text("ایده‌ات را قاب بگیر.", fontFamily = Vazir, fontWeight = FontWeight.Bold, fontSize = 30.sp, lineHeight = 40.sp)
        Spacer(Modifier.height(6.dp))
        Text("یک پروژه بساز و ویدئوهایت را روی تایم‌لاین بچین.", fontFamily = Vazir, color = Muted, fontSize = 14.sp)
        Spacer(Modifier.height(24.dp))
        Button(onClick = create, modifier = Modifier.fillMaxWidth().height(58.dp), shape = RoundedCornerShape(17.dp), colors = ButtonDefaults.buttonColors(containerColor = Mint, contentColor = Color(0xFF151D0A))) {
            Icon(Icons.Default.Add, null); Spacer(Modifier.width(8.dp)); Text("شروع پروژه جدید", fontFamily = Vazir, fontWeight = FontWeight.Bold)
        }
        Spacer(Modifier.height(30.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("پروژه‌های من", fontFamily = Vazir, fontWeight = FontWeight.Bold, fontSize = 18.sp)
            Spacer(Modifier.weight(1f)); Text("${projects.size} پروژه", fontFamily = Vazir, color = Muted, fontSize = 12.sp)
        }
        Spacer(Modifier.height(12.dp))
        if (projects.isEmpty()) {
            Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(Modifier.size(76.dp).clip(RoundedCornerShape(25.dp)).background(Color(0xFF151925)), contentAlignment = Alignment.Center) { Icon(Icons.Default.Movie, null, tint = Mint, modifier = Modifier.size(34.dp)) }
                    Spacer(Modifier.height(14.dp)); Text("هنوز پروژه‌ای نیست", fontFamily = Vazir, fontWeight = FontWeight.SemiBold)
                    Text("پروژه‌ها فقط روی همین دستگاه ذخیره می‌شوند.", fontFamily = Vazir, color = Muted, fontSize = 12.sp)
                }
            }
        } else LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.weight(1f)) {
            items(projects, key = { it.id }) { project -> ProjectCard(project, { open(project.id) }, { showDelete = project.id }) }
        }
        Spacer(Modifier.height(16.dp))
        Text("ساخته‌شده برای تدوین آفلاین · نسخه ۰٫۱", fontFamily = Vazir, color = Color(0xFF6F778A), fontSize = 11.sp, modifier = Modifier.align(Alignment.CenterHorizontally).padding(bottom = 12.dp))
    }
    showDelete?.let { id -> AlertDialog(onDismissRequest = { showDelete = null }, title = { Text("حذف پروژه؟", fontFamily = Vazir) }, text = { Text("این کار برگشت‌پذیر نیست.", fontFamily = Vazir) }, confirmButton = { TextButton(onClick = { delete(id); showDelete = null }) { Text("حذف", fontFamily = Vazir, color = Color(0xFFFF7881)) } }, dismissButton = { TextButton(onClick = { showDelete = null }) { Text("انصراف", fontFamily = Vazir) } }) }
}

@Composable
private fun ProjectCard(project: ProjectEntity, open: () -> Unit, delete: () -> Unit) {
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(17.dp)).background(Color(0xFF151925)).clickable(onClick = open).padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(52.dp).clip(RoundedCornerShape(13.dp)).background(Brush.linearGradient(listOf(Color(0xFF263A34), Color(0xFF29233A)))), contentAlignment = Alignment.Center) { Icon(Icons.Default.Movie, null, tint = Mint) }
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(project.title, fontFamily = Vazir, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text("${project.aspect}  ·  ${java.text.SimpleDateFormat("yyyy/MM/dd", Locale("fa")).format(java.util.Date(project.updatedAt))}", fontFamily = Vazir, color = Muted, fontSize = 11.sp)
        }
        TextButton(onClick = delete) { Icon(Icons.Default.DeleteOutline, null, tint = Muted) }
    }
}

@Composable
private fun EditorScreen(vm: StudioViewModel, back: () -> Unit) {
    val context = LocalContext.current
    val project by vm.activeProject.collectAsState()
    val timeline by vm.timeline.collectAsState()
    val message by vm.message.collectAsState()
    val canUndo by vm.canUndo.collectAsState()
    val canRedo by vm.canRedo.collectAsState()
    var playhead by remember { mutableLongStateOf(0L) }
    var exportBusy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    var player by remember { mutableStateOf<ExoPlayer?>(null) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            runCatching { context.contentResolver.takePersistableUriPermission(uri, android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION) }
            vm.addMedia(uri)
        }
    }
    val selected = timeline.selected
    LaunchedEffect(selected?.id, selected?.sourceInUs, selected?.sourceOutUs) {
        player?.release(); player = null
        if (selected != null) {
            player = ExoPlayer.Builder(context).build().apply {
                setMediaItem(MediaItem.Builder().setUri(Uri.parse(selected.uri)).setClippingConfiguration(MediaItem.ClippingConfiguration.Builder().setStartPositionMs(selected.sourceInUs / 1000).setEndPositionMs(selected.sourceOutUs / 1000).build()).build())
                prepare(); playWhenReady = false
                addListener(object : androidx.media3.common.Player.Listener {
                    override fun onEvents(player: Player, events: Player.Events) {
                        val prefix = timeline.clips.takeWhile { it.id != selected.id }.sumOf { it.durationUs }
                        playhead = prefix + (player.currentPosition * 1000 * selected.speed).toLong()
                    }
                })
            }
        }
    }
    DisposableEffect(Unit) { onDispose { player?.release() } }
    Column(Modifier.fillMaxSize().background(Color(0xFF090B12))) {
        Row(Modifier.fillMaxWidth().height(58.dp).padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = back) { Icon(Icons.Default.ArrowBack, "بازگشت", tint = Color.White) }
            Column(Modifier.weight(1f)) { Text(project?.title ?: "پروژه", fontFamily = Vazir, fontWeight = FontWeight.SemiBold, maxLines = 1); Text("ذخیره خودکار فعال", fontFamily = Vazir, color = Mint, fontSize = 10.sp) }
            TextButton(onClick = { vm.undo() }, enabled = canUndo) { Icon(Icons.Default.Undo, "واگرد", tint = if (canUndo) Color.White else Muted) }
            TextButton(onClick = { vm.redo() }, enabled = canRedo) { Icon(Icons.Default.Redo, "ازنو", tint = if (canRedo) Color.White else Muted) }
            IconButton(enabled = selected != null && !exportBusy, onClick = { selected?.let { clip -> exportBusy = true; scope.launch { exportClip(context, clip, { exportBusy = false; android.widget.Toast.makeText(context, "خروجی ویدئو ذخیره شد؛ پوشه Movies/Ravan Studio را بررسی کن.", android.widget.Toast.LENGTH_LONG).show() }, { exportBusy = false; android.widget.Toast.makeText(context, "خروجی ناموفق بود. فضای ذخیره‌سازی یا سازگاری ویدئو را بررسی کن.", android.widget.Toast.LENGTH_LONG).show() }) } } }) { Icon(Icons.Default.FileDownload, "خروجی", tint = Mint) }
        }
        Box(Modifier.fillMaxWidth().weight(1f).padding(horizontal = 12.dp).clip(RoundedCornerShape(20.dp)).background(Color(0xFF10141E)), contentAlignment = Alignment.Center) {
            if (selected == null) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) { Icon(Icons.Default.Movie, null, tint = Color(0xFF555E70), modifier = Modifier.size(38.dp)); Spacer(Modifier.height(8.dp)); Text("رسانه‌ای به پروژه اضافه کن", fontFamily = Vazir, color = Muted, fontSize = 13.sp) }
            } else {
                AndroidView(factory = { viewContext -> PlayerView(viewContext).apply { useController = false; this.player = player } }, update = { it.player = player }, modifier = Modifier.fillMaxSize())
                Surface(Modifier.align(Alignment.BottomEnd).padding(10.dp), color = Color(0x99000000), shape = RoundedCornerShape(8.dp)) { Text("${project?.aspect ?: "9:16"}  ·  1080p", fontFamily = Vazir, fontSize = 10.sp, modifier = Modifier.padding(horizontal = 9.dp, vertical = 5.dp)) }
            }
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 13.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = { player?.let { if (it.isPlaying) it.pause() else it.play() } }, enabled = selected != null) { Icon(if (player?.isPlaying == true) Icons.Default.Pause else Icons.Default.PlayArrow, "پخش", tint = Mint, modifier = Modifier.size(30.dp)) }
            Text(formatTime(playhead), fontFamily = Vazir, color = Color.White, fontSize = 12.sp)
            Slider(
                value = selected?.let { clip -> ((playhead - timeline.clips.takeWhile { it.id != clip.id }.sumOf { it.durationUs }).toFloat() / max(1L, clip.durationUs)).coerceIn(0f, 1f) } ?: 0f,
                onValueChange = { fraction -> selected?.let { clip -> val prefix = timeline.clips.takeWhile { it.id != clip.id }.sumOf { it.durationUs }; playhead = prefix + (clip.durationUs * fraction).toLong(); player?.seekTo((clip.durationUs * fraction / 1000).toLong()) } },
                enabled = selected != null, modifier = Modifier.weight(1f).padding(horizontal = 8.dp), colors = SliderDefaults.colors(thumbColor = Mint, activeTrackColor = Mint)
            )
            Surface(color = Color(0xFF171C29), shape = RoundedCornerShape(8.dp)) { Text("${timeline.clips.size}  ·  ${formatTime(timeline.durationUs)}", fontFamily = Vazir, color = Muted, fontSize = 10.sp, modifier = Modifier.padding(horizontal = 8.dp, vertical = 7.dp)) }
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("تایم‌لاین", fontFamily = Vazir, color = Muted, fontSize = 12.sp)
            Spacer(Modifier.weight(1f))
            IconButton(onClick = { vm.split(playhead) }, enabled = selected != null) { Icon(Icons.Default.ContentCut, "برش", tint = Color.White) }
            IconButton(onClick = { vm.deleteSelected() }, enabled = selected != null) { Icon(Icons.Default.DeleteOutline, "حذف", tint = Color(0xFFFF858B)) }
            FilledTonalButton(onClick = { picker.launch(arrayOf("video/*")) }, shape = RoundedCornerShape(12.dp)) { Icon(Icons.Default.Add, null); Spacer(Modifier.width(4.dp)); Text("رسانه", fontFamily = Vazir, fontSize = 12.sp) }
        }
        TimelineStrip(timeline.clips, timeline.selectedId, { id ->
            vm.select(id); val clip = timeline.clips.find { it.id == id }; if (clip != null) { playhead = timeline.clips.takeWhile { it.id != id }.sumOf { it.durationUs }; player?.seekTo(0) }
        }, Modifier.padding(horizontal = 12.dp))
        if (exportBusy) LinearProgressIndicator(modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp), color = Mint)
        Text("برای برش، پخش‌نما را جابه‌جا کن و قیچی را بزن. خروجی در حال حاضر کلیپ انتخاب‌شده را رندر می‌کند.", fontFamily = Vazir, color = Color(0xFF777F91), fontSize = 10.sp, lineHeight = 16.sp, modifier = Modifier.padding(horizontal = 20.dp, vertical = 12.dp))
        Spacer(Modifier.height(6.dp))
    }
    LaunchedEffect(message) { message?.let { android.widget.Toast.makeText(context, it, android.widget.Toast.LENGTH_SHORT).show(); vm.dismissMessage() } }
}

@Composable
private fun TimelineStrip(clips: List<Clip>, selectedId: String?, onSelect: (String) -> Unit, modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth().height(76.dp).horizontalScroll(rememberScrollState()).background(Color(0xFF0D1018), RoundedCornerShape(14.dp)).padding(8.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        if (clips.isEmpty()) Box(Modifier.width(220.dp).fillMaxHeight().clip(RoundedCornerShape(10.dp)).border(1.dp, Color(0xFF343B4B), RoundedCornerShape(10.dp)).padding(8.dp), contentAlignment = Alignment.Center) { Text("+ افزودن رسانه", fontFamily = Vazir, color = Muted, fontSize = 12.sp) }
        clips.forEachIndexed { index, clip ->
            val width = (clip.durationUs / 1_000_000f * 24f).coerceIn(82f, 220f).dp
            Column(Modifier.width(width).fillMaxHeight().clip(RoundedCornerShape(10.dp)).background(if (clip.id == selectedId) Color(0xFF35452B) else Color(0xFF202635)).border(if (clip.id == selectedId) 1.5.dp else 0.dp, if (clip.id == selectedId) Mint else Color.Transparent, RoundedCornerShape(10.dp)).clickable { onSelect(clip.id) }.padding(horizontal = 9.dp, vertical = 7.dp), verticalArrangement = Arrangement.SpaceBetween) {
                Text("${(index + 1).toString().padStart(2, '0')}  ${clip.title}", fontFamily = Vazir, fontWeight = FontWeight.SemiBold, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(formatTime(clip.durationUs), fontFamily = Vazir, color = Muted, fontSize = 10.sp)
            }
        }
    }
}

private fun formatTime(us: Long): String {
    val seconds = (us.coerceAtLeast(0) / 1_000_000).toInt()
    return "%02d:%02d".format(Locale.US, seconds / 60, seconds % 60)
}

private suspend fun exportClip(context: Context, clip: Clip, done: () -> Unit, failed: () -> Unit) {
    val out = File(context.cacheDir, "ravan-${System.currentTimeMillis()}.mp4")
    val mediaItem = MediaItem.Builder().setUri(clip.uri).setClippingConfiguration(MediaItem.ClippingConfiguration.Builder().setStartPositionMs(clip.sourceInUs / 1000).setEndPositionMs(clip.sourceOutUs / 1000).build()).build()
    val edited = EditedMediaItem.Builder(mediaItem).setFrameRate(30).build()
    val sequence = EditedMediaItemSequence.Builder(listOf(edited)).build()
    val composition = Composition.Builder(sequence).build()
    withContext(Dispatchers.Main) {
        try {
            val transformer = Transformer.Builder(context).addListener(object : Transformer.Listener {
                override fun onCompleted(composition: Composition, exportResult: ExportResult) {
                    Thread {
                        var pendingUri: Uri? = null
                        val saved = runCatching {
                            if (Build.VERSION.SDK_INT >= 29) {
                                val values = ContentValues().apply {
                                    put(MediaStore.Video.Media.DISPLAY_NAME, "Ravan_${System.currentTimeMillis()}.mp4")
                                    put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
                                    put(MediaStore.Video.Media.RELATIVE_PATH, "${Environment.DIRECTORY_MOVIES}/Ravan Studio")
                                    put(MediaStore.Video.Media.IS_PENDING, 1)
                                }
                                val destination = context.contentResolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values) ?: error("No destination")
                                pendingUri = destination
                                context.contentResolver.openOutputStream(destination)?.use { target -> out.inputStream().use { source -> source.copyTo(target) } } ?: error("Cannot open destination")
                                context.contentResolver.update(destination, ContentValues().apply { put(MediaStore.Video.Media.IS_PENDING, 0) }, null, null)
                            } else {
                                val folder = File(context.getExternalFilesDir(Environment.DIRECTORY_MOVIES), "Ravan Studio").apply { mkdirs() }
                                File(folder, "Ravan_${System.currentTimeMillis()}.mp4").outputStream().use { target -> out.inputStream().use { source -> source.copyTo(target) } }
                            }
                        }.isSuccess
                        if (!saved) pendingUri?.let { context.contentResolver.delete(it, null, null) }
                        out.delete()
                        android.os.Handler(context.mainLooper).post { if (saved) done() else failed() }
                    }.start()
                }
                override fun onError(composition: Composition, exportResult: ExportResult, exportException: ExportException) { out.delete(); failed() }
            }).build()
            transformer.start(composition, out.absolutePath)
        } catch (_: Exception) { out.delete(); failed() }
    }
}
