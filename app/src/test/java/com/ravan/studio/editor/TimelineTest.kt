package com.ravan.studio.editor

import org.junit.Assert.*
import org.junit.Test

class TimelineTest {
    private fun clip(id: String, start: Long = 0, end: Long = 10_000_000) = Clip(id, "file:///$id.mp4", id, start, end)

    @Test fun splitKeepsTotalDurationAndCreatesTwoSourceRanges() {
        val history = TimelineHistory(TimelineState(listOf(clip("one")), "one"))
        assertTrue(history.splitSelected(4_000_000))
        assertEquals(2, history.state.clips.size)
        assertEquals(10_000_000, history.state.durationUs)
        assertEquals(4_000_000, history.state.clips[0].sourceOutUs)
        assertEquals(4_000_000, history.state.clips[1].sourceInUs)
    }

    @Test fun invalidSplitDoesNotMutateTimeline() {
        val original = TimelineState(listOf(clip("one")), "one")
        val history = TimelineHistory(original)
        assertFalse(history.splitSelected(0))
        assertFalse(history.splitSelected(original.durationUs))
        assertEquals(original, history.state)
    }

    @Test fun deleteAndUndoRestoreTheSelectedClip() {
        val history = TimelineHistory(TimelineState(listOf(clip("a"), clip("b")), "b"))
        assertTrue(history.deleteSelected())
        assertEquals(listOf("a"), history.state.clips.map { it.id })
        history.undo()
        assertEquals(listOf("a", "b"), history.state.clips.map { it.id })
        assertEquals("b", history.state.selectedId)
        history.redo()
        assertEquals(listOf("a"), history.state.clips.map { it.id })
    }

    @Test fun speedChangesTimelineDurationWithoutChangingSourceBounds() {
        val fast = clip("fast").copy(speed = 2f)
        assertEquals(5_000_000, fast.durationUs)
        assertEquals(10_000_000, fast.sourceOutUs)
    }
}
