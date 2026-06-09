export const ACCEPTED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp'
];

export const MAX_FILE_SIZE = 52428800; // 50MB

export function isValidImageFile(file: File): boolean {
  return ACCEPTED_MIME_TYPES.includes(file.type);
}

export function isValidFileSize(file: File): boolean {
  return file.size <= MAX_FILE_SIZE;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

export function validateFiles(files: File[]): { valid: File[]; invalid: Array<{ file: File; reason: string }> } {
  const valid: File[] = [];
  const invalid: Array<{ file: File; reason: string }> = [];

  files.forEach(file => {
    if (!isValidImageFile(file)) {
      invalid.push({ file, reason: `Invalid type: ${file.type}` });
    } else if (!isValidFileSize(file)) {
      invalid.push({ file, reason: `Too large: ${formatFileSize(file.size)}` });
    } else {
      valid.push(file);
    }
  });

  return { valid, invalid };
}
