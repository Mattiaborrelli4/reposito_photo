import { query } from '../config/database.js';
import { FileService } from '../services/fileService.js';
import logger from '../utils/logger.js';

export class PhotoController {
  /**
   * Upload single or multiple photos
   */
  static async uploadPhotos(req, res) {
    try {
      const files = req.files;
      const uploadedPhotos = [];
      const failed = [];

      if (!files || files.length === 0) {
        res.status(400).json({ error: 'No files uploaded' });
        return;
      }

      for (const file of files) {
        try {
          // Read file content for BLOB storage
          const fileBuffer = await import('fs/promises').then(fs => fs.readFile(file.path));

          // Generate unique filename (sanitize: remove spaces and special chars)
          const timestamp = Date.now();
          const sanitizedOriginalname = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
          const newFilename = `original_${timestamp}_${sanitizedOriginalname}`;

          // Move file to permanent storage
          const filePath = await FileService.savePhoto(file.path, newFilename);

          // Insert into database
          const result = await query(
            `INSERT INTO photos (filename, original_filename, file_path, file_size, mime_type, blob_data)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [newFilename, file.originalname, filePath, file.size, file.mimetype, fileBuffer]
          );

          const photo = result.rows[0];
          uploadedPhotos.push({
            id: photo.id,
            filename: photo.filename,
            url: `/api/photos/${photo.id}`,
            size: photo.file_size
          });

          // Cleanup temp file
          await import('fs/promises').then(fs => fs.unlink(file.path));

          logger.info(`Photo uploaded: ${photo.id} - ${photo.original_filename}`);
        } catch (error) {
          logger.error(`Failed to upload ${file.originalname}:`, error);
          failed.push({
            filename: file.originalname,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      res.status(201).json({
        success: true,
        uploaded: uploadedPhotos,
        failed
      });
    } catch (error) {
      logger.error('Upload error:', error);
      res.status(500).json({ error: 'Internal server error during upload' });
    }
  }

  /**
   * Get all active photos (paginated)
   */
  static async getAllPhotos(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const offset = (page - 1) * limit;

      const result = await query(
        `SELECT id, filename, original_filename, file_size, mime_type, upload_date
         FROM photos
         WHERE is_deleted = false
         ORDER BY upload_date DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );

      const countResult = await query(
        'SELECT COUNT(*) as total FROM photos WHERE is_deleted = false'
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
      logger.error('Get photos error:', error);
      res.status(500).json({ error: 'Failed to retrieve photos' });
    }
  }

  /**
   * Get single photo by ID
   */
  static async getPhotoById(req, res) {
    try {
      const { id } = req.params;
      const result = await query(
        'SELECT * FROM photos WHERE id = $1 AND is_deleted = false',
        [id]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Photo not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      logger.error('Get photo error:', error);
      res.status(500).json({ error: 'Failed to retrieve photo' });
    }
  }

  /**
   * Serve photo image by ID (from BLOB database)
   */
  static async servePhotoImage(req, res) {
    try {
      const { id } = req.params;
      const result = await query(
        'SELECT filename, mime_type, blob_data FROM photos WHERE id = $1 AND is_deleted = false',
        [id]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Photo not found' });
        return;
      }

      const photo = result.rows[0];

      if (!photo.blob_data) {
        res.status(404).json({ error: 'Photo image data not found' });
        return;
      }

      res.setHeader('Content-Type', photo.mime_type);
      res.setHeader('Cache-Control', 'public, max-age=31536000'); // 1 year cache
      res.send(photo.blob_data);
    } catch (error) {
      logger.error('Serve photo image error:', error);
      res.status(500).json({ error: 'Failed to serve photo image' });
    }
  }

  /**
   * Soft delete photo (move to trash)
   */
  static async deletePhoto(req, res) {
    try {
      const { id } = req.params;

      // Get photo details
      const photoResult = await query(
        'SELECT * FROM photos WHERE id = $1 AND is_deleted = false',
        [id]
      );

      if (photoResult.rows.length === 0) {
        res.status(404).json({ error: 'Photo not found' });
        return;
      }

      const photo = photoResult.rows[0];

      // Move file to trash
      await FileService.moveToTrash(photo.file_path, photo.filename);

      // Update database
      await query(
        `UPDATE photos
         SET is_deleted = true, deleted_date = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [id]
      );

      // Log action
      await query(
        `INSERT INTO audit_log (photo_id, action, ip_address, user_agent)
         VALUES ($1, $2, $3, $4)`,
        [id, 'delete', req.ip, req.get('User-Agent') || '']
      );

      logger.info(`Photo deleted: ${id}`);

      res.json({ success: true, message: 'Photo moved to trash' });
    } catch (error) {
      logger.error('Delete photo error:', error);
      res.status(500).json({ error: 'Failed to delete photo' });
    }
  }

  /**
   * Restore photo from trash
   */
  static async restorePhoto(req, res) {
    try {
      const { id } = req.params;

      // Get photo details
      const photoResult = await query(
        'SELECT * FROM photos WHERE id = $1 AND is_deleted = true',
        [id]
      );

      if (photoResult.rows.length === 0) {
        res.status(404).json({ error: 'Photo not found in trash' });
        return;
      }

      const photo = photoResult.rows[0];

      // Move file back from trash
      const newPath = await FileService.restoreFromTrash(
        photo.file_path,
        photo.filename
      );

      // Update database
      await query(
        `UPDATE photos
         SET is_deleted = false, deleted_date = NULL, file_path = $2, updated_at = NOW()
         WHERE id = $1`,
        [id, newPath]
      );

      // Log action
      await query(
        `INSERT INTO audit_log (photo_id, action, ip_address, user_agent)
         VALUES ($1, $2, $3, $4)`,
        [id, 'restore', req.ip, req.get('User-Agent') || '']
      );

      logger.info(`Photo restored: ${id}`);

      res.json({ success: true, message: 'Photo restored from trash' });
    } catch (error) {
      logger.error('Restore photo error:', error);
      res.status(500).json({ error: 'Failed to restore photo' });
    }
  }

  /**
   * Permanently delete photo
   */
  static async permanentDeletePhoto(req, res) {
    try {
      const { id } = req.params;

      // Get photo details
      const photoResult = await query(
        'SELECT * FROM photos WHERE id = $1',
        [id]
      );

      if (photoResult.rows.length === 0) {
        res.status(404).json({ error: 'Photo not found' });
        return;
      }

      const photo = photoResult.rows[0];

      // Delete from filesystem
      await FileService.deleteFile(photo.file_path);

      // Delete from database
      await query('DELETE FROM photos WHERE id = $1', [id]);

      logger.info(`Photo permanently deleted: ${id}`);

      res.json({ success: true, message: 'Photo permanently deleted' });
    } catch (error) {
      logger.error('Permanent delete error:', error);
      res.status(500).json({ error: 'Failed to permanently delete photo' });
    }
  }

  /**
   * Download single photo
   */
  static async downloadPhoto(req, res) {
    try {
      const { id } = req.params;

      const result = await query(
        'SELECT * FROM photos WHERE id = $1 AND is_deleted = false',
        [id]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Photo not found' });
        return;
      }

      const photo = result.rows[0];

      // Check if file exists on filesystem
      const fileExists = await FileService.fileExists(photo.file_path);

      if (!fileExists && photo.blob_data) {
        // Fallback to BLOB data
        logger.info(`File not found, serving from BLOB: ${id}`);
        res.setHeader('Content-Type', photo.mime_type);
        res.setHeader('Content-Disposition', `attachment; filename="${photo.original_filename}"`);
        res.send(photo.blob_data);
        return;
      }

      if (!fileExists) {
        res.status(404).json({ error: 'File not found' });
        return;
      }

      // Serve file from filesystem
      res.setHeader('Content-Type', photo.mime_type);
      res.setHeader('Content-Disposition', `attachment; filename="${photo.original_filename}"`);
      res.download(photo.file_path, photo.original_filename);
    } catch (error) {
      logger.error('Download error:', error);
      res.status(500).json({ error: 'Failed to download photo' });
    }
  }

  /**
   * Download multiple photos as ZIP
   */
  static async downloadMultiplePhotos(req, res) {
    try {
      const ids = req.query.ids;
      const idArray = ids.split(',').map(id => parseInt(id.trim()));

      if (idArray.length === 0) {
        res.status(400).json({ error: 'No photo IDs provided' });
        return;
      }

      const result = await query(
        `SELECT * FROM photos WHERE id = ANY($1) AND is_deleted = false`,
        [idArray]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'No photos found' });
        return;
      }

      const photos = result.rows;

      // Create ZIP on-the-fly using archiver
      const archiver = await import('archiver');
      const zip = archiver.default('zip', { zlib: { level: 9 } });

      const date = new Date().toISOString().split('T')[0];
      res.attachment(`photos_${date}.zip`);
      zip.pipe(res);

      for (const photo of photos) {
        const fileExists = await FileService.fileExists(photo.file_path);

        if (fileExists) {
          zip.file(photo.file_path, { name: photo.original_filename });
        } else if (photo.blob_data) {
          zip.append(photo.blob_data, { name: photo.original_filename });
        }
      }

      await zip.finalize();

      logger.info(`ZIP downloaded: ${photos.length} photos`);
    } catch (error) {
      logger.error('Download ZIP error:', error);
      res.status(500).json({ error: 'Failed to create ZIP archive' });
    }
  }

  /**
   * Get system statistics
   */
  static async getStats(req, res) {
    try {
      const totalResult = await query(
        'SELECT COUNT(*) as count FROM photos WHERE is_deleted = false'
      );

      const trashResult = await query(
        'SELECT COUNT(*) as count FROM photos WHERE is_deleted = true'
      );

      const sizeResult = await query(
        'SELECT SUM(file_size) as size FROM photos WHERE is_deleted = false'
      );

      res.json({
        totalPhotos: parseInt(totalResult.rows[0].count),
        trashPhotos: parseInt(trashResult.rows[0].count),
        totalSize: parseInt(sizeResult.rows[0].size) || 0
      });
    } catch (error) {
      logger.error('Get stats error:', error);
      res.status(500).json({ error: 'Failed to retrieve statistics' });
    }
  }
}
