import { Router } from 'express';
import { PhotoController } from '../controllers/photoController.js';
import { upload } from '../config/upload.js';
import { validateUpload } from '../middleware/uploadMiddleware.js';

const router = Router();

// Get all active photos (paginated)
router.get('/', PhotoController.getAllPhotos.bind(PhotoController));

// Get single photo by ID
router.get('/:id', PhotoController.getPhotoById.bind(PhotoController));

// Serve photo image by ID (from database BLOB)
router.get('/:id/image', PhotoController.servePhotoImage.bind(PhotoController));

// Upload photos (single or multiple)
router.post(
  '/upload',
  upload.array('photos', 100), // Max 100 files at once
  validateUpload,
  PhotoController.uploadPhotos.bind(PhotoController)
);

// Download single photo
router.get('/:id/download', PhotoController.downloadPhoto.bind(PhotoController));

// Download multiple photos as ZIP
router.get('/download', PhotoController.downloadMultiplePhotos.bind(PhotoController));

// Soft delete photo (move to trash)
router.delete('/:id', PhotoController.deletePhoto.bind(PhotoController));

// Restore photo from trash
router.patch('/:id/restore', PhotoController.restorePhoto.bind(PhotoController));

// Permanently delete photo
router.delete('/:id/permanent', PhotoController.permanentDeletePhoto.bind(PhotoController));

export default router;
