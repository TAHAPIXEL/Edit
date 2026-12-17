package com.ravan.studio.editor

import android.app.Application
import android.media.MediaMetadataRetriever
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.ravan.studio.data.ClipEntity
import com.ravan.studio.data.ProjectDatabase
import com.ravan.studio.data.ProjectEntity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

class StudioViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = ProjectDatabase.get(application).projectDao()
    val projects = dao.observeProjects()
    private val _timeline = MutableStateFlow(TimelineState())
    val timeline: StateFlow<TimelineState> = _timeline.asStateFlow()
    private val _activeProject = MutableStateFlow<ProjectEntity?>(null)
    val activeProject: StateFlow<ProjectEntity?> = _activeProject.asStateFlow()
    private val _message = MutableStateFlow<String?>(null)
    val message: StateFlow<String?> = _message.asStateFlow()
    private val _canUndo = MutableStateFlow(false)
    val canUndo: StateFlow<Boolean> = _canUndo.asStateFlow()
    private val _canRedo = MutableStateFlow(false)
    val canRedo: StateFlow<Boolean> = _canRedo.asStateFlow()
    private var history = TimelineHistory()
    private var loadedId: String? = null
    private val persistMutex = Mutex()

    fun createProject(name: String = "پروژه جدید") = viewModelScope.launch {
        val project = ProjectEntity(UUID.randomUUID().toString(), name.trim().ifBlank { "پروژه جدید" })
        dao.saveProject(project)
        openProject(project.id)
    }

    fun openProject(id: String) = viewModelScope.launch {
        val project = dao.findProject(id) ?: return@launch
        val clips = dao.getClips(id).map { Clip(it.clipId, it.uri, it.title, it.sourceInUs, it.sourceOutUs, it.track, it.speed) }
        loadedId = id
        _activeProject.value = project
        history = TimelineHistory(TimelineState(clips, clips.firstOrNull()?.id))
        _timeline.value = history.state
        updateHistoryButtons()
    }

    fun closeProject() { _activeProject.value = null; loadedId = null }
    fun deleteProject(id: String) = viewModelScope.launch(Dispatchers.IO) {
        dao.deleteProjectClips(id)
        dao.deleteProject(id)
    }

    fun addMedia(uri: Uri) = viewModelScope.launch {
        val project = _activeProject.value ?: return@launch
        val metadata = withContext(Dispatchers.IO) {
            runCatching {
                val retriever = MediaMetadataRetriever()
                try {
                    retriever.setDataSource(getApplication<Application>(), uri)
                    retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull()?.times(1_000L) ?: 0L
                } finally { retriever.release() }
            }.getOrDefault(0L)
        }
        if (metadata < 1_000L) { _message.value = "این رسانه قابل خواندن نیست."; return@launch }
        val clip = Clip(UUID.randomUUID().toString(), uri.toString(), "کلیپ ${history.state.clips.size + 1}", 0, metadata)
        update(history.state.copy(clips = history.state.clips + clip, selectedId = clip.id))
        persist(project.id)
    }

    fun select(id: String) { update(history.state.copy(selectedId = id), save = false) }
    fun split(timeUs: Long) { if (history.splitSelected(timeUs)) commit() else _message.value = "نقطه برش باید داخل کلیپ باشد." }
    fun deleteSelected() { if (history.deleteSelected()) commit() }
    fun undo() { history.undo(); _timeline.value = history.state; updateHistoryButtons(); persistCurrent() }
    fun redo() { history.redo(); _timeline.value = history.state; updateHistoryButtons(); persistCurrent() }
    fun move(id: String, index: Int) { if (history.move(id, index)) commit() }
    fun trim(inUs: Long, outUs: Long) { if (history.trimSelected(inUs, outUs)) commit() }
    fun dismissMessage() { _message.value = null }

    private fun update(state: TimelineState, save: Boolean = true) { history.apply(state); _timeline.value = history.state; updateHistoryButtons(); if (save) persistCurrent() }
    private fun commit() { _timeline.value = history.state; updateHistoryButtons(); persistCurrent() }
    private fun updateHistoryButtons() { _canUndo.value = history.canUndo; _canRedo.value = history.canRedo }
    private fun persistCurrent() { loadedId?.let { persist(it) } }
    private fun persist(id: String) {
        val snapshot = history.state.clips.toList()
        viewModelScope.launch(Dispatchers.IO) {
            persistMutex.withLock {
                val old = dao.findProject(id) ?: return@withLock
                dao.saveProject(old.copy(updatedAt = System.currentTimeMillis()))
                dao.clearClips(id)
                dao.saveClips(snapshot.mapIndexed { index, clip -> ClipEntity(id, index, clip.id, clip.uri, clip.title, clip.sourceInUs, clip.sourceOutUs, clip.track, clip.speed) })
            }
        }
    }
}
