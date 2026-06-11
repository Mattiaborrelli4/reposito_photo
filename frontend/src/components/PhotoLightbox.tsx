import React, { useState, useEffect, useCallback } from 'react';
import { photosApi } from '../services/api';
import './PhotoLightbox.css';

interface Photo {
  id: number;
  filename: string;
  original_filename: string;
}

interface PhotoLightboxProps {
  photos: Photo[];
  initialIndex?: number;
  onClose: () => void;
}

const PhotoLightbox: React.FC<PhotoLightboxProps> = ({
  photos,
  initialIndex = 0,
  onClose
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentPhoto = photos[currentIndex];
  const hasNext = currentIndex < photos.length - 1;
  const hasPrev = currentIndex > 0;

  const goToNext = useCallback(() => {
    if (hasNext) {
      setCurrentIndex(prev => prev + 1);
    }
  }, [hasNext]);

  const goToPrev = useCallback(() => {
    if (hasPrev) {
      setCurrentIndex(prev => prev - 1);
    }
  }, [hasPrev]);

  const handleDownload = async () => {
    if (!currentPhoto) return;

    try {
      setLoading(true);
      const response = await photosApi.download(currentPhoto.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = currentPhoto.original_filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Download failed:', err);
      setError('Download failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!currentPhoto) return;

    if (window.confirm(`Spostare "${currentPhoto.original_filename}" nel cestino?`)) {
      try {
        await photosApi.delete(currentPhoto.id);
        // Close lightbox after delete
        onClose();
        // Refresh parent's photo list by triggering a reload
        window.location.reload();
      } catch (err) {
        console.error('Delete failed:', err);
        setError('Delete failed');
      }
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowRight':
          goToNext();
          break;
        case 'ArrowLeft':
          goToPrev();
          break;
        case 'Escape':
          onClose();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev, onClose]);

  // Prevent body scroll when lightbox is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  if (!currentPhoto) return null;

  // Use API endpoint to serve image from database (reliable with spaces/special chars)
  const imageSrc = `/api/photos/${currentPhoto.id}/image`;

  return (
    <div className="lightbox-overlay" onClick={onClose}>
      <div className="lightbox-content" onClick={e => e.stopPropagation()}>
        {/* Close button */}
        <button className="lightbox-close" onClick={onClose} title="Close (ESC)">
          ×
        </button>

        {/* Navigation arrows */}
        {hasPrev && (
          <button className="lightbox-nav lightbox-prev" onClick={goToPrev} title="Previous (←)">
            ‹
          </button>
        )}

        {hasNext && (
          <button className="lightbox-nav lightbox-next" onClick={goToNext} title="Next (→)">
            ›
          </button>
        )}

        {/* Photo */}
        <div className="lightbox-photo-container">
          <img
            src={imageSrc}
            alt={currentPhoto.original_filename}
            className="lightbox-photo"
            onError={() => setError('Failed to load image')}
          />
          {error && <div className="lightbox-error">{error}</div>}
        </div>

        {/* Photo info */}
        <div className="lightbox-info">
          <div className="lightbox-filename" title={currentPhoto.original_filename}>
            {currentPhoto.original_filename}
          </div>
          <div className="lightbox-counter">
            {currentIndex + 1} / {photos.length}
          </div>
        </div>

        {/* Actions */}
        <div className="lightbox-actions">
          <button
            onClick={handleDownload}
            disabled={loading}
            className="lightbox-action download"
            title="Download"
          >
            {loading ? '...' : '↓'}
          </button>
          <button
            onClick={handleDelete}
            className="lightbox-action delete"
            title="Delete"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
};

export default PhotoLightbox;
