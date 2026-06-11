import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { TrashCleanupService } from './backend/services/trashCleanupService.js';
import { globalErrorHandler, notFoundHandler } from './backend/middleware/errorHandler.js';
import logger from './backend/utils/logger.js';

// Load environment variables
dotenv.config();

// Import routes
import photoRoutes from './backend/routes/photos.js';
import trashRoutes from './backend/routes/trash.js';
import systemRoutes from './backend/routes/system.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Serve static files (uploaded photos)
app.use('/uploads', express.static('uploads'));

// Serve frontend static files
app.use(express.static(path.join(process.cwd(), 'frontend', 'dist')));

// API Routes
app.use('/api/photos', photoRoutes);
app.use('/api/trash', trashRoutes);
app.use('/api', systemRoutes);

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(globalErrorHandler);

// Start server
app.listen(PORT, () => {
  logger.info(`Server running on http://localhost:${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);

  // Start trash cleanup cron job
  TrashCleanupService.start();
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Shutting down gracefully...');
  TrashCleanupService.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received');
  TrashCleanupService.stop();
  process.exit(0);
});

export default app;
