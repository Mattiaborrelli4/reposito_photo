import cron from 'node-cron';
import { query } from '../config/database.js';
import { FileService } from './fileService.js';
import logger from '../utils/logger.js';

const TRASH_RETENTION_DAYS = parseInt(process.env.TRASH_RETENTION_DAYS || '30');

export class TrashCleanupService {
  private static task: cron.ScheduledTask | null = null;

  /**
   * Start the cron job for auto-deleting old trash items
   * Runs every day at midnight
   */
  static start(): void {
    if (this.task) {
      logger.warn('Trash cleanup cron job already running');
      return;
    }

    // Schedule: 0 0 * * * (every day at midnight)
    this.task = cron.schedule('0 0 * * *', async () => {
      logger.info('Running trash cleanup cron job');
      await this.cleanupOldTrash();
    });

    logger.info('Trash cleanup cron job started (schedule: 0 0 * * *)');
  }

  /**
   * Stop the cron job
   */
  static stop(): void {
    if (this.task) {
      this.task.stop();
      this.task = null;
      logger.info('Trash cleanup cron job stopped');
    }
  }

  /**
   * Cleanup trash items older than retention period
   */
  static async cleanupOldTrash(): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - TRASH_RETENTION_DAYS);

      // Get photos to delete
      const result = await query(
        `SELECT id, filename, file_path
         FROM photos
         WHERE is_deleted = true
         AND deleted_date < $1`,
        [cutoffDate]
      );

      const photosToDelete = result.rows;

      if (photosToDelete.length === 0) {
        logger.info('No photos to cleanup (trash is empty or all items are recent)');
        return;
      }

      logger.info(`Found ${photosToDelete.length} photos to cleanup`);

      // Delete each photo
      for (const photo of photosToDelete) {
        try {
          await FileService.deleteFile(photo.file_path);
          await query('DELETE FROM photos WHERE id = $1', [photo.id]);
          logger.info(`Auto-deleted photo: ${photo.id} - ${photo.filename}`);
        } catch (error) {
          logger.error(`Failed to delete photo ${photo.id}:`, error);
        }
      }

      logger.info(`Trash cleanup completed: ${photosToDelete.length} photos permanently deleted`);
    } catch (error) {
      logger.error('Trash cleanup error:', error);
    }
  }

  /**
   * Manually trigger cleanup (for testing)
   */
  static async triggerCleanup(): Promise<{ deleted: number }> {
    await this.cleanupOldTrash();
    const result = await query(
      'SELECT COUNT(*) as count FROM photos WHERE is_deleted = true'
    );
    const remaining = parseInt(result.rows[0].count);
    return { deleted: remaining };
  }
}
