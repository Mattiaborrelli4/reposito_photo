import { Router } from 'express';
import { TrashController } from '../controllers/trashController.js';

const router = Router();

// Get all photos in trash (paginated)
router.get('/', TrashController.getTrashPhotos.bind(TrashController));

// Empty trash permanently
router.delete('/empty', TrashController.emptyTrash.bind(TrashController));

export default router;
