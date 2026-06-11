import React, { useState } from 'react';
import { photosApi } from '../services/api';
import './PhotoCard.css';

interface PhotoCardProps {
  photo: {
    id: number;
    filename: string;
    original_filename: string;
    upload_date: string;
    file_size: number;
  };
  onSelect?: (id: number) => void;
  onDownload?: (id: number) => void;
  onDelete?: (id: number) => void;
  onClick?: (photo: any) => void;
  selected?: boolean;
}

const PhotoCard: React.FC<PhotoCardProps> = ({
  photo,
  onSelect,
  onDownload,
  onDelete,
  onClick,
  selected = false
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Use API endpoint to serve image from database (reliable with spaces/special chars)
  const imageSrc = `/api/photos/${photo.id}/image`;

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const handleDownload = async () => {
    try {
      setLoading(true);
      const response = await photosApi.download(photo.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = photo.original_filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      onDownload?.(photo.id);
    } catch (error) {
      console.error('Download failed:', error);
      setError('Download failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    if (window.confirm(`Spostare "${photo.original_filename}" nel cestino?`)) {
      onDelete?.(photo.id);
    }
  };

  const truncateFilename = (filename: string, maxLength = 30): string => {
    if (filename.length <= maxLength) return filename;
    return filename.substring(0, maxLength - 3) + '...';
  };

  return (
    <div className={`photo-card ${selected ? 'selected' : ''}`}>
      <div className="photo-card-checkbox">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelect?.(photo.id)}
        />
      </div>

      <div className="photo-card-image" onClick={() => onClick?.(photo)}>
        <img
          src={imageSrc}
          alt={photo.original_filename}
          loading="lazy"
          onError={() => setError('Image load failed')}
        />
      </div>

      <div className="photo-card-info" onClick={() => onClick?.(photo)}>
        <div className="photo-card-filename" title={photo.original_filename}>
          {truncateFilename(photo.original_filename)}
        </div>
        <div className="photo-card-meta">
          <span className="photo-card-date">{formatDate(photo.upload_date)}</span>
          <span className="photo-card-size">{formatFileSize(photo.file_size)}</span>
        </div>
      </div>

      <div className="photo-card-actions">
        <button
          onClick={handleDownload}
          disabled={loading}
          className="photo-card-button download"
          title="Download"
        >
          {loading ? '...' : '↓'}
        </button>
        <button
          onClick={handleDelete}
          className="photo-card-button delete"
          title="Delete"
        >
          ×
        </button>
      </div>

      {error && <div className="photo-card-error">{error}</div>}
    </div>
  );
};

export default PhotoCard;
