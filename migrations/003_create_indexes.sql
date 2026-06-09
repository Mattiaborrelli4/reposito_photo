-- Index for querying photos by upload date (most recent first)
CREATE INDEX IF NOT EXISTS idx_photos_upload_date ON photos(upload_date DESC);

-- Index for querying deleted photos
CREATE INDEX IF NOT EXISTS idx_photos_is_deleted ON photos(is_deleted, deleted_date);

-- Index for audit log queries
CREATE INDEX IF NOT EXISTS idx_audit_log_photo_id ON audit_log(photo_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit_log(timestamp DESC);
