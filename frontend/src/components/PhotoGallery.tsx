import React, { useState, useCallback, useRef, useEffect } from 'react';
import PhotoGrid from './PhotoGrid';
import UploadZone from './UploadZone';
import PhotoLightbox from './PhotoLightbox';
import { photosApi } from '../services/api';
import './PhotoGallery.css';

interface Photo {
  id: number;
  filename: string;
  original_filename: string;
  upload_date: string;
  file_size: number;
}

const PhotoGallery: React.FC = () => {
  const [trashMode, setTrashMode] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isDraggingGlobal, setIsDraggingGlobal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadComplete = useCallback((count: number) => {
    setShowUploadModal(false);
    window.location.reload();
  }, []);

  const handlePhotoClick = useCallback((photo: Photo, index: number) => {
    setSelectedPhotoIndex(index);
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setSelectedPhotoIndex(null);
  }, []);

  const handlePhotoDelete = useCallback(() => {
    window.location.reload();
  }, []);

  const handlePhotoRestore = useCallback(() => {
    window.location.reload();
  }, []);

  const toggleTrashMode = useCallback(() => {
    setTrashMode(prev => !prev);
  }, []);

  // Global drag & drop handling
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (!trashMode) {
        setIsDraggingGlobal(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      setIsDraggingGlobal(false);
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      setIsDraggingGlobal(false);

      if (!trashMode && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        setShowUploadModal(true);
        // Small delay to ensure modal is rendered
        setTimeout(() => {
          // Trigger file input
          const input = document.querySelector('input[type="file"]') as HTMLInputElement;
          if (input) {
            const dataTransfer = new DataTransfer();
            for (let i = 0; i < e.dataTransfer.files.length; i++) {
              dataTransfer.items.add(e.dataTransfer.files[i]);
            }
            input.files = dataTransfer.files;
            // Trigger change event
            const event = new Event('change', { bubbles: true });
            input.dispatchEvent(event);
          }
        }, 100);
      }
    };

    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('dragleave', handleDragLeave);
    document.addEventListener('drop', handleDrop);

    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('dragleave', handleDragLeave);
      document.removeEventListener('drop', handleDrop);
    };
  }, [trashMode]);

  return (
    <div className={`photo-gallery ${isDraggingGlobal ? 'dragging-over' : ''}`}>
      <header className="gallery-header">
        <h1>Photo Gallery</h1>
        <div className="gallery-actions">
          {!trashMode && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="action-btn upload-btn"
              title="Add photos"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              <span>Add</span>
            </button>
          )}
          <button
            onClick={toggleTrashMode}
            className={`action-btn trash-toggle ${trashMode ? 'active' : ''}`}
            title={trashMode ? 'Gallery' : 'Trash'}
          >
            {trashMode ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            )}
            <span>{trashMode ? 'Gallery' : 'Trash'}</span>
          </button>
          <button
            onClick={() => window.location.reload()}
            className="action-btn refresh-btn"
            title="Refresh"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10"/>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
            </svg>
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {isDraggingGlobal && (
        <div className="global-drop-overlay">
          <div className="drop-message">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            <p>Drop to upload photos</p>
          </div>
        </div>
      )}

      {showUploadModal && (
        <div className="upload-modal" onClick={() => setShowUploadModal(false)}>
          <div className="upload-modal-content" onClick={e => e.stopPropagation()}>
            <button
              className="upload-modal-close"
              onClick={() => setShowUploadModal(false)}
            >
              ×
            </button>
            <UploadZone onUploadComplete={handleUploadComplete} />
          </div>
        </div>
      )}

      <PhotoGrid
        trashMode={trashMode}
        onPhotoDelete={handlePhotoDelete}
        onPhotoRestore={handlePhotoRestore}
        onPhotoClick={handlePhotoClick}
        onPhotosLoad={setPhotos}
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
          <p>Photo sharing system - Free access</p>
          <p className="gallery-hint">💡 Drag photos above to upload</p>
        </div>
      </footer>
    </div>
  );
};

export default PhotoGallery;
