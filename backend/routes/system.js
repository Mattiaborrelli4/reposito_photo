import { Router } from 'express';
import { PhotoController } from '../controllers/photoController.js';
import { query } from '../config/database.js';

const router = Router();

// Health check
router.get('/health', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'healthy', database: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'unhealthy', database: 'disconnected' });
  }
});

// Get system statistics
router.get('/stats', PhotoController.getStats.bind(PhotoController));

export default router;
