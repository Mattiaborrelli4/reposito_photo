import React, { useState, useCallback } from 'react';
import PhotoGrid from './PhotoGrid';
import UploadZone from './UploadZone';
import PhotoLightbox from './PhotoLightbox';
import { systemApi } from '../services/api';
import './PhotoGallery.css';

interface Photo {
  id: number;
  filename: string;
  original_filename: string;
  file_path: string;
  upload_date: string;
  file_size: number;
}

const PhotoGallery: React.FC = () => {
  const [trashMode, setTrashMode] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);

  const handleUploadComplete = useCallback((count: number) => {
    // Reload photos after upload
    window.location.reload();
  }, []);

  const handlePhotoClick = useCallback((photo: Photo, index: number) => {
    setSelectedPhotoIndex(index);
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setSelectedPhotoIndex(null);
  }, []);

  const handlePhotoDelete = useCallback(() => {
    // Reload photos after delete
    window.location.reload();
  }, []);

  const handlePhotoRestore = useCallback(() => {
    // Reload photos after restore
    window.location.reload();
  }, []);

  const toggleTrashMode = useCallback(() => {
    setTrashMode(prev => !prev);
  }, []);

  return (
    <div className="photo-gallery">
      <header className="gallery-header">
        <h1>📸 Photo Gallery</h1>
        <div className="gallery-actions">
          <button
            onClick={toggleTrashMode}
            className={`trash-toggle ${trashMode ? 'active' : ''}`}
          >
            {trashMode ? '📷 Galleria' : '🗑 Cestino'}
          </button>
          <button onClick={() => window.location.reload()} className="refresh-btn">
            🔄 Aggiorna
          </button>
        </div>
      </header>

      {!trashMode && (
        <UploadZone onUploadComplete={handleUploadComplete} />
      )}

      <PhotoGrid
        trashMode={trashMode}
        onPhotoDelete={handlePhotoDelete}
        onPhotoRestore={handlePhotoRestore}
      />

      {selectedPhotoIndex !== null && !trashMode && photos.length > 0 && (
        <PhotoLightbox
          photos={photos}
          initialIndex={selectedPhotoIndex}
          onClose={handleCloseLightbox}
        />
      )}

      <footer className="gallery-footer">
        <div className="gallery-info">
          <p>Sistema di condivisione foto - Accesso libero</p>
          <p className="gallery-hint">💡 Trascina le foto qui sopra per caricarle</p>
        </div>
      </footer>
    </div>
  );
};

export default PhotoGallery;
