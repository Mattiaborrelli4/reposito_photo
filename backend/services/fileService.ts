import fs from 'fs/promises';
import path from 'path';
import logger from '../utils/logger.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
const PHOTOS_DIR = path.join(UPLOAD_DIR, 'photos');
const TRASH_DIR = path.join(UPLOAD_DIR, 'trash');
const TEMP_DIR = path.join(UPLOAD_DIR, 'temp');

export class FileService {
  /**
   * Ensure all upload directories exist
   */
  static async ensureDirectories(): Promise<void> {
    const dirs = [PHOTOS_DIR, TRASH_DIR, TEMP_DIR];
    for (const dir of dirs) {
      try {
        await fs.access(dir);
      } catch {
        await fs.mkdir(dir, { recursive: true });
        logger.info(`Created directory: ${dir}`);
      }
    }
  }

  /**
   * Get date-based path for photo storage
   * Format: uploads/photos/YYYY/MM/DD/
   */
  static getDatePath(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return path.join(PHOTOS_DIR, String(year), month, day);
  }

  /**
   * Get trash path for deleted photos
   * Format: uploads/trash/YYYY/MM/DD/
   */
  static getTrashPath(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return path.join(TRASH_DIR, String(year), month, day);
  }

  /**
   * Save uploaded file to permanent location
   */
  static async savePhoto(
    tempPath: string,
    filename: string
  ): Promise<string> {
    const targetDir = this.getDatePath();
    await fs.mkdir(targetDir, { recursive: true });

    const targetPath = path.join(targetDir, filename);
    await fs.rename(tempPath, targetPath);

    logger.info(`Saved photo: ${targetPath}`);
    return targetPath;
  }

  /**
   * Move photo to trash
   */
  static async moveToTrash(
    currentPath: string,
    filename: string
  ): Promise<string> {
    const trashDir = this.getTrashPath();
    await fs.mkdir(trashDir, { recursive: true });

    const trashPath = path.join(trashDir, filename.replace('original_', 'deleted_'));
    await fs.rename(currentPath, trashPath);

    logger.info(`Moved to trash: ${trashPath}`);
    return trashPath;
  }

  /**
   * Restore photo from trash
   */
  static async restoreFromTrash(
    trashPath: string,
    filename: string
  ): Promise<string> {
    const photoDir = this.getDatePath();
    await fs.mkdir(photoDir, { recursive: true });

    const photoPath = path.join(photoDir, filename);
    await fs.rename(trashPath, photoPath);

    logger.info(`Restored from trash: ${photoPath}`);
    return photoPath;
  }

  /**
   * Permanently delete file
   */
  static async deleteFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
      logger.info(`Deleted file: ${filePath}`);
    } catch (error) {
      logger.warn(`Failed to delete file ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * Check if file exists
   */
  static async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get file stats
   */
  static async getFileStats(filePath: string): Promise<{ size: number; exists: boolean }> {
    try {
      const stats = await fs.stat(filePath);
      return { size: stats.size, exists: true };
    } catch {
      return { size: 0, exists: false };
    }
  }
}
