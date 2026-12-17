package com.ravan.studio.editor

import kotlin.math.abs

/** A source-media segment on the project timeline. Times are microseconds to retain frame precision. */
data class Clip(
    val id: String,
    val uri: String,
    val title: String,
    val sourceInUs: Long = 0L,
    val sourceOutUs: Long,
    val track: Int = 0,
    val speed: Float = 1f,
) {
    init { require(sourceInUs >= 0 && sourceOutUs > sourceInUs); require(track >= 0); require(speed > 0f) }
    val durationUs: Long get() = ((sourceOutUs - sourceInUs) / speed).toLong()
}

data class TimelineState(val clips: List<Clip> = emptyList(), val selectedId: String? = null) {
    val durationUs: Long get() = clips.sumOf { it.durationUs }
    val selected: Clip? get() = clips.firstOrNull { it.id == selectedId }
}

/** Immutable edit operations make undo/redo deterministic and safe to persist. */
class TimelineHistory(initial: TimelineState = TimelineState(), private val limit: Int = 100) {
    var state: TimelineState = initial
        private set
    private val undo = ArrayDeque<TimelineState>()
    private val redo = ArrayDeque<TimelineState>()
    val canUndo get() = undo.isNotEmpty()
    val canRedo get() = redo.isNotEmpty()

    fun apply(next: TimelineState) {
        if (next == state) return
        undo.addLast(state)
        if (undo.size > limit) undo.removeFirst()
        state = next
        redo.clear()
    }
    fun undo() { if (canUndo) { redo.addLast(state); state = undo.removeLast() } }
    fun redo() { if (canRedo) { undo.addLast(state); state = redo.removeLast() } }

    fun splitSelected(atTimelineUs: Long): Boolean {
        val clip = state.selected ?: return false
        val start = state.clips.takeWhile { it.id != clip.id }.sumOf { it.durationUs }
        val localUs = atTimelineUs - start
        if (localUs <= 0 || localUs >= clip.durationUs) return false
        val sourceSplit = clip.sourceInUs + (localUs * clip.speed).toLong()
        val left = clip.copy(id = "${clip.id}-a-${sourceSplit}", sourceOutUs = sourceSplit)
        val right = clip.copy(id = "${clip.id}-b-${sourceSplit}", sourceInUs = sourceSplit)
        val index = state.clips.indexOfFirst { it.id == clip.id }
        val result = state.clips.toMutableList().apply { removeAt(index); add(index, right); add(index, left) }
        apply(TimelineState(result, left.id))
        return true
    }

    fun deleteSelected(): Boolean {
        val index = state.clips.indexOfFirst { it.id == state.selectedId }
        if (index < 0) return false
        val result = state.clips.toMutableList().apply { removeAt(index) }
        apply(TimelineState(result, result.getOrNull(index.coerceAtMost(result.lastIndex))?.id))
        return true
    }

    fun move(id: String, toIndex: Int): Boolean {
        val from = state.clips.indexOfFirst { it.id == id }
        if (from < 0 || state.clips.isEmpty()) return false
        val list = state.clips.toMutableList()
        val item = list.removeAt(from)
        list.add(toIndex.coerceIn(0, list.size), item)
        apply(state.copy(clips = list))
        return true
    }

    fun trimSelected(inUs: Long, outUs: Long): Boolean {
        val clip = state.selected ?: return false
        val start = inUs.coerceIn(0, clip.sourceOutUs - 1)
        val end = outUs.coerceIn(start + 1, clip.sourceOutUs)
        if (abs(start - clip.sourceInUs) < 1 && end == clip.sourceOutUs) return false
        apply(state.copy(clips = state.clips.map { if (it.id == clip.id) it.copy(sourceInUs = start, sourceOutUs = end) else it }))
        return true
    }
}

fun snapTime(timeUs: Long, frameRate: Int = 30, thresholdUs: Long = 80_000): Long {
    val frameUs = 1_000_000L / frameRate.coerceAtLeast(1)
    val snapped = ((timeUs + frameUs / 2) / frameUs) * frameUs
    return if (abs(snapped - timeUs) <= thresholdUs) snapped else timeUs
}
