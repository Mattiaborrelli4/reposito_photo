import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import logger from '../utils/logger.js';
import { isValidImageFile, isValidFileSize } from '../utils/validators.js';

export const validateUpload = (req: Request, res: Response, next: NextFunction) => {
  const files = req.files as Express.Multer.File[] || [];
  const file = req.file as Express.Multer.File | undefined;

  const allFiles = file ? [file, ...files] : files;

  if (allFiles.length === 0) {
    return res.status(400).json({
      error: 'No files uploaded'
    });
  }

  const errors: string[] = [];

  allFiles.forEach((file, index) => {
    // Validate file type
    if (!isValidImageFile(file)) {
      errors.push(`File ${index + 1}: Invalid type ${file.mimetype}`);
    }

    // Validate file size
    if (!isValidFileSize(file.size)) {
      errors.push(`File ${index + 1}: Too large (${file.size} bytes)`);
    }
  });

  if (errors.length > 0) {
    logger.warn('Upload validation failed:', errors);
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

export const handleUploadErrors = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'File too large',
        maxSize: process.env.MAX_FILE_SIZE || '50MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'Too many files uploaded'
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: 'Unexpected file field'
      });
    }
    return res.status(400).json({
      error: 'Upload error',
      details: err.message
    });
  }

  if (err.message?.includes('Invalid file type')) {
    return res.status(400).json({
      error: err.message
    });
  }

  next(err);
};
