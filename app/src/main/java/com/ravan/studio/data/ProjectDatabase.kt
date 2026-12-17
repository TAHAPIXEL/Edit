package com.ravan.studio.data

import android.content.Context
import androidx.room.Database
import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "projects")
data class ProjectEntity(
    @PrimaryKey val id: String,
    val title: String,
    val aspect: String = "9:16",
    val updatedAt: Long = System.currentTimeMillis(),
)

@Entity(tableName = "clips", primaryKeys = ["projectId", "position"])
data class ClipEntity(
    val projectId: String,
    val position: Int,
    val clipId: String,
    val uri: String,
    val title: String,
    val sourceInUs: Long,
    val sourceOutUs: Long,
    val track: Int,
    val speed: Float,
)

@Dao
interface ProjectDao {
    @Query("SELECT * FROM projects ORDER BY updatedAt DESC") fun observeProjects(): Flow<List<ProjectEntity>>
    @Query("SELECT * FROM projects WHERE id = :id LIMIT 1") suspend fun findProject(id: String): ProjectEntity?
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun saveProject(project: ProjectEntity)
    @Query("DELETE FROM projects WHERE id = :id") suspend fun deleteProject(id: String)
    @Query("DELETE FROM clips WHERE projectId = :id") suspend fun deleteProjectClips(id: String)
    @Query("SELECT * FROM clips WHERE projectId = :id ORDER BY position") suspend fun getClips(id: String): List<ClipEntity>
    @Query("DELETE FROM clips WHERE projectId = :id") suspend fun clearClips(id: String)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun saveClips(clips: List<ClipEntity>)
}

@Database(entities = [ProjectEntity::class, ClipEntity::class], version = 1, exportSchema = true)
abstract class ProjectDatabase : RoomDatabase() {
    abstract fun projectDao(): ProjectDao
    companion object {
        @Volatile private var instance: ProjectDatabase? = null
        fun get(context: Context) = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(context.applicationContext, ProjectDatabase::class.java, "ravan-projects.db").build().also { instance = it }
        }
    }
}
