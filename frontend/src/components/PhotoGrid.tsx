import React, { useState, useEffect, useCallback, useRef } from 'react';
import { photosApi, trashApi } from '../services/api';
import PhotoCard from './PhotoCard';
import './PhotoGrid.css';

interface Photo {
  id: number;
  filename: string;
  original_filename: string;
  upload_date: string;
  file_size: number;
  file_path: string;
}

interface PhotoGridProps {
  trashMode?: boolean;
  onPhotoDelete?: (id: number) => void;
  onPhotoRestore?: (id: number) => void;
  onPhotoClick?: (photo: Photo, index: number) => void;
  onPhotosLoad?: (photos: Photo[]) => void;
}

const PhotoGrid: React.FC<PhotoGridProps> = ({
  trashMode = false,
  onPhotoDelete,
  onPhotoRestore,
  onPhotoClick,
  onPhotosLoad
}) => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedPhotos, setSelectedPhotos] = useState<Set<number>>(new Set());
  const observerTarget = useRef<HTMLDivElement>(null);

  const fetchPhotos = useCallback(async (pageNum = 1) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = trashMode 
        ? await trashApi.getAll(pageNum, 50) 
        : await photosApi.getAll(pageNum, 50);
      
      const data = response.data;

      if (pageNum === 1) {
        setPhotos(data.photos);
        onPhotosLoad?.(data.photos);
      } else {
        setPhotos(prev => {
          const next = [...prev, ...data.photos];
          onPhotosLoad?.(next);
          return next;
        });
      }

      setHasMore(data.pagination.page < data.pagination.totalPages);
    } catch (err) {
      console.error('Failed to fetch photos:', err);
      setError('Failed to load photos');
    } finally {
      setLoading(false);
    }
  }, [trashMode]);

  useEffect(() => {
    fetchPhotos(1);
  }, [trashMode]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          setPage(prev => {
            const nextPage = prev + 1;
            fetchPhotos(nextPage);
            return nextPage;
          });
        }
      },
      { threshold: 1.0 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMore, loading, fetchPhotos]);

  const handleSelectPhoto = (photoId: number) => {
    setSelectedPhotos(prev => {
      const newSet = new Set(prev);
      if (newSet.has(photoId)) {
        newSet.delete(photoId);
      } else {
        newSet.add(photoId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedPhotos.size === photos.length) {
      setSelectedPhotos(new Set());
    } else {
      setSelectedPhotos(new Set(photos.map(p => p.id)));
    }
  };

  const handleDelete = async (photoId: number) => {
    try {
      await photosApi.delete(photoId);
      setPhotos(prev => prev.filter(p => p.id !== photoId));
      setSelectedPhotos(prev => {
        const newSet = new Set(prev);
        newSet.delete(photoId);
        return newSet;
      });
      onPhotoDelete?.(photoId);
      alert('Foto spostata nel cestino');
    } catch (error) {
      console.error('Delete failed:', error);
      alert('Errore durante l\'eliminazione');
    }
  };

  const handleRestore = async (photoId: number) => {
    try {
      await photosApi.restore(photoId);
      setPhotos(prev => prev.filter(p => p.id !== photoId));
      setSelectedPhotos(prev => {
        const newSet = new Set(prev);
        newSet.delete(photoId);
        return newSet;
      });
      onPhotoRestore?.(photoId);
      alert('Foto ripristinata');
    } catch (error) {
      console.error('Restore failed:', error);
      alert('Errore durante il ripristino');
    }
  };

  const handleDownloadSelected = async () => {
    if (selectedPhotos.size === 0) return;

    try {
      const ids = Array.from(selectedPhotos);
      const response = await photosApi.downloadMultiple(ids);
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/zip' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `photos_${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setSelectedPhotos(new Set());
      alert('Download completato');
    } catch (error) {
      console.error('Download failed:', error);
      alert('Errore durante il download');
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedPhotos.size === 0) return;

    if (!window.confirm(`Spostare ${selectedPhotos.size} foto nel cestino?`)) return;

    try {
      await Promise.all(
        Array.from(selectedPhotos).map(id => photosApi.delete(id))
      );
      setPhotos(prev => prev.filter(p => !selectedPhotos.has(p.id)));
      setSelectedPhotos(new Set());
      alert(`${selectedPhotos.size} foto spostate nel cestino`);
    } catch (error) {
      console.error('Delete failed:', error);
      alert('Errore durante l\'eliminazione');
    }
  };

  if (error) {
    return <div className="photo-grid-error">{error}</div>;
  }

  return (
    <div className="photo-grid-container">
      <div className="photo-grid-actions">
        <button onClick={handleSelectAll}>
          {selectedPhotos.size === photos.length ? 'Deseleziona tutti' : 'Seleziona tutti'}
        </button>
        {selectedPhotos.size > 0 && (
          <>
            <span>{selectedPhotos.size} foto selezionate</span>
            <button onClick={handleDownloadSelected} className="download-btn">
              Download selected
            </button>
            {!trashMode && (
              <button onClick={handleDeleteSelected} className="delete-btn">
                Delete selected
              </button>
            )}
          </>
        )}
      </div>

      {loading && photos.length === 0 && (
        <div className="photo-grid-loading">Caricamento foto...</div>
      )}

      <div className="photo-grid">
        {photos.map((photo, index) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            selected={selectedPhotos.has(photo.id)}
            onSelect={handleSelectPhoto}
            onDelete={trashMode ? handleRestore : handleDelete}
            onClick={() => onPhotoClick?.(photo, index)}
          />
        ))}
      </div>

      {hasMore && (
        <div ref={observerTarget} className="photo-grid-loading-more">
          Caricamento altre foto...
        </div>
      )}

      {!hasMore && photos.length > 0 && (
        <div className="photo-grid-end">
          Fine della galleria
        </div>
      )}

      {!loading && photos.length === 0 && (
        <div className="photo-grid-empty">
          {trashMode ? 'Il cestino è vuoto' : 'Nessuna foto caricata'}
        </div>
      )}
    </div>
  );
};

export default PhotoGrid;
