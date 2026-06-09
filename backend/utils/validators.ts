export const ACCEPTED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp'
];

export const MAX_FILE_SIZE = 52428800; // 50MB in bytes

export function isValidImageFile(file: Express.Multer.File): boolean {
  return ACCEPTED_MIME_TYPES.includes(file.mimetype);
}

export function isValidFileSize(fileSize: number): boolean {
  return fileSize <= MAX_FILE_SIZE;
}

export function sanitizeFilename(filename: string): string {
  // Remove path traversal attempts
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
