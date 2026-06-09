export interface Photo {
  id: number;
  filename: string;
  original_filename: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  upload_date: Date;
  is_deleted: boolean;
  deleted_date: Date | null;
  blob_data: Buffer | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreatePhotoDTO {
  filename: string;
  original_filename: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  blob_data: Buffer;
}

export interface UpdatePhotoDTO {
  is_deleted?: boolean;
  deleted_date?: Date | null;
}
