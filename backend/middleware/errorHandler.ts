import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger.js';

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  logger.error('Global error handler:', err);

  // Multer errors
  if (err.name === 'MulterError' || err.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({
      error: 'File too large',
      maxSize: process.env.MAX_FILE_SIZE || '50MB'
    });
    return;
  }

  // Entity too large
  if (err.type === 'entity.too.large') {
    res.status(413).json({
      error: 'Payload too large'
    });
    return;
  }

  // PostgreSQL errors
  if (err.code && err.code.startsWith('23')) { // 23XXX is integrity constraint violation
    res.status(400).json({
      error: 'Database constraint violation'
    });
    return;
  }

  // Default 500
  res.status(500).json({
    error: 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
};

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    error: 'Not found',
    path: req.path
  });
};
