import { Response, Request } from 'express';
import { query } from '../config/database.js';
import { FileService } from '../services/fileService.js';
import logger from '../utils/logger.js';

export class TrashController {
  /**
   * Get all photos in trash
   */
  static async getTrashPhotos(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = (page - 1) * limit;

      const result = await query(
        `SELECT id, filename, original_filename, file_size, mime_type, upload_date, deleted_date
         FROM photos
         WHERE is_deleted = true
         ORDER BY deleted_date DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );

      const countResult = await query(
        'SELECT COUNT(*) as total FROM photos WHERE is_deleted = true'
      );

      const photos = result.rows;
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);

      res.json({
        photos,
        pagination: {
          page,
          limit,
          total,
          totalPages
        }
      });
    } catch (error) {
      logger.error('Get trash error:', error);
      res.status(500).json({ error: 'Failed to retrieve trash' });
    }
  }

  /**
   * Empty trash permanently
   */
  static async emptyTrash(req: Request, res: Response): Promise<void> {
    try {
      // Get all photos in trash
      const result = await query(
        'SELECT * FROM photos WHERE is_deleted = true'
      );

      const photos = result.rows;

      // Delete all files and database records
      for (const photo of photos) {
        await FileService.deleteFile(photo.file_path);
        await query('DELETE FROM photos WHERE id = $1', [photo.id]);
      }

      logger.info(`Trash emptied: ${photos.length} photos permanently deleted`);

      res.json({
        success: true,
        message: `Permanently deleted ${photos.length} photos`
      });
    } catch (error) {
      logger.error('Empty trash error:', error);
      res.status(500).json({ error: 'Failed to empty trash' });
    }
  }
}
