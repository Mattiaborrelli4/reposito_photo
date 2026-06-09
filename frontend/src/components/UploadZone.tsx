import React, { useState, useCallback, useRef } from 'react';
import { photosApi } from '../services/api';
import { validateFiles } from '../utils/validators';
import './UploadZone.css';

interface UploadZoneProps {
  onUploadComplete?: (count: number) => void;
}

interface PreviewFile {
  file: File;
  preview: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

const UploadZone: React.FC<UploadZoneProps> = ({ onUploadComplete }) => {
  const [previews, setPreviews] = useState<PreviewFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFiles = useCallback((files: FileList) => {
    const fileArray = Array.from(files);
    const { valid, invalid } = validateFiles(fileArray);

    // Show warnings for invalid files
    if (invalid.length > 0) {
      const warnings = invalid.map(({ file, reason }) => `${file.name}: ${reason}`);
      alert(`Some files were rejected:\n${warnings.join('\n')}`);
    }

    // Create previews for valid files
    const newPreviews: PreviewFile[] = valid.map(file => {
      const preview = URL.createObjectURL(file);
      return { file, preview, status: 'pending' };
    });

    setPreviews(prev => [...prev, ...newPreviews]);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  }, [processFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      // Reset input to allow selecting same files again
      e.target.value = '';
    }
  }, [processFiles]);

  const removePreview = useCallback((index: number) => {
    setPreviews(prev => {
      const newPreviews = [...prev];
      URL.revokeObjectURL(newPreviews[index].preview);
      newPreviews.splice(index, 1);
      return newPreviews;
    });
  }, []);

  const uploadFiles = useCallback(async () => {
    if (previews.length === 0) return;

    setUploading(true);
    const formData = new FormData();

    // Add all pending files
    previews.forEach(({ file, status }) => {
      if (status === 'pending') {
        formData.append('photos', file);
      }
    });

    try {
      const response = await photosApi.upload(formData);
      const { uploaded, failed } = response.data;

      // Update preview statuses
      setPreviews(prev =>
        prev.map(p => {
          const wasUploaded = uploaded.some((u: any) => u.filename.includes(p.file.name));
          const hadError = failed.some((f: any) => f.filename === p.file.name);

          if (wasUploaded) {
            return { ...p, status: 'success' as const };
          } else if (hadError) {
            return { ...p, status: 'error' as const, error: failed.find((f: any) => f.filename === p.file.name)?.error || 'Unknown error' };
          }
          return p;
        })
      );

      // Show summary
      alert(`Upload completato:\n✅ ${uploaded.length} foto caricate\n❌ ${failed.length} fallite`);

      // Clear previews after 3 seconds
      setTimeout(() => {
        previews.forEach(p => URL.revokeObjectURL(p.preview));
        setPreviews([]);
      }, 3000);

      onUploadComplete?.(uploaded.length);
    } catch (error: any) {
      console.error('Upload failed:', error);
      alert(`Errore durante l'upload: ${error.response?.data?.error || error.message}`);
      setPreviews(prev =>
        prev.map(p => p.status === 'pending' ? { ...p, status: 'error' as const, error: 'Upload failed' } : p)
      );
    } finally {
      setUploading(false);
    }
  }, [previews, onUploadComplete]);

  const clearPreviews = useCallback(() => {
    previews.forEach(p => URL.revokeObjectURL(p.preview));
    setPreviews([]);
  }, [previews]);

  return (
    <div className="upload-zone-container">
      <div
        className={`upload-zone ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/gif,image/webp"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <div className="upload-zone-content" onClick={() => fileInputRef.current?.click()}>
          <div className="upload-zone-icon">📁</div>
          <div className="upload-zone-text">
            <p>Trascina le foto qui o clicca per selezionare</p>
            <p className="upload-zone-subtext">JPG, PNG, GIF, WebP • Max 50MB per foto</p>
          </div>
        </div>
      </div>

      {previews.length > 0 && (
        <div className="upload-previews">
          <div className="upload-previews-header">
            <span>{previews.length} foto pronte per il caricamento</span>
            <button onClick={clearPreviews} className="clear-btn">Cancella tutto</button>
          </div>

          <div className="upload-previews-grid">
            {previews.map((preview, index) => (
              <div key={index} className={`upload-preview ${preview.status}`}>
                <img src={preview.preview} alt={preview.file.name} />
                <div className="upload-preview-info">
                  <span className="upload-preview-name">{preview.file.name}</span>
                  <span className="upload-preview-size">
                    {((preview.file.size / 1024 / 1024).toFixed(2))} MB
                  </span>
                </div>
                {preview.status === 'pending' && (
                  <button
                    onClick={() => removePreview(index)}
                    className="upload-preview-remove"
                  >
                    ✕
                  </button>
                )}
                {preview.status === 'uploading' && (
                  <div className="upload-preview-status">⏳</div>
                )}
                {preview.status === 'success' && (
                  <div className="upload-preview-status">✅</div>
                )}
                {preview.status === 'error' && (
                  <div className="upload-preview-status" title={preview.error}>
                    ❌
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="upload-previews-actions">
            <button
              onClick={uploadFiles}
              disabled={uploading || previews.every(p => p.status !== 'pending')}
              className="upload-btn"
            >
              {uploading ? 'Caricamento in corso...' : `Carica ${previews.filter(p => p.status === 'pending').length} foto`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadZone;
