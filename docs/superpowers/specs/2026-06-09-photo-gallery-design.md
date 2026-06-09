# Photo Gallery - Design Document

**Project Name:** photo-gallery
**Location:** C:\Users\matti\Desktop\photo-gallery
**Date:** 2026-06-09
**Status:** Design Approved

---

## Overview

Sistema di condivisione foto personale per gruppo ristretto (1-3 persone). Accesso libero tramite link, nessuna autenticazione. Funzionalità complete di upload, visualizzazione, download (singolo/multiplo), e eliminazione con cestino auto-pulente (30 giorni).

---

## Requirements Summary

### Functional Requirements
- Upload multiplo foto (drag & drop + selezione file)
- Visualizzazione griglia scorrevole con scroll infinito
- Ingrandimento foto con navigazione frecce destra/sinistra
- Download singolo e multiplo (ZIP)
- Eliminazione con cestino (soft delete)
- Recupero dal cestino
- Auto-eliminazione cestino dopo 30 giorni

### Non-Functional Requirements
- 1-3 utenti simultanei
- 100-1000 foto totali
- Performance ottimizzate per questo range
- Storage doppio: filesystem + database BLOB (ridondanza)
- Nessuna compressione: qualità originale mantenuta
- Nessuna modifica foto: solo visualizzazione

### Constraints
- Technology: Node.js + Express + PostgreSQL
- Location: Desktop application (localhost)
- No backup system (manuale)
- No authentication (accesso libero)

---

## Architecture

### Approach: Monolite Semplificato (Consigliato)

Backend e frontend separati ma comunicano direttamente. Architettura semplice, manutenibile, perfetta per il scope del progetto.

### Project Structure

```
photo-gallery/
├── backend/                 # Node.js + Express
│   ├── config/              # Configurazioni (DB, upload)
│   ├── models/              # Modelli database
│   ├── routes/              # API endpoints
│   ├── controllers/         # Logica business
│   ├── middleware/          # Validation, error handlers
│   ├── services/            # Servizi (upload, cestino, schedulatore)
│   └── utils/               # Utility helpers
├── frontend/                # React + Vite
│   ├── components/          # Componenti UI
│   ├── pages/               # Pagine
│   ├── services/            # API client
│   └── utils/               # Utility
├── uploads/                 # Storage fisico delle foto
│   ├── photos/              # Foto attive (YYYY/MM/DD)
│   ├── trash/               # Foto nel cestino
│   └── temp/                # Temporanei upload
├── logs/                    # Logs applicazione
├── package.json
└── server.js                # Entry point
```

### Technology Stack
- Backend: Node.js 18+, Express, TypeScript, Multer, node-cron
- Database: PostgreSQL (pgAdmin esistente)
- Frontend: React, Vite, Axios, React Virtualized (scroll)
- Storage: Filesystem + Database BLOB (ridondanza)

---

## Database Schema

### Table: photos

```sql
CREATE TABLE photos (
    id SERIAL PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,           -- Nome file generato
    original_filename VARCHAR(255) NOT NULL,   -- Nome originale utente
    file_path VARCHAR(500) NOT NULL,           -- Path filesystem
    file_size BIGINT NOT NULL,                 -- Dimensione bytes
    mime_type VARCHAR(100) NOT NULL,           -- image/jpeg, etc
    upload_date TIMESTAMP DEFAULT NOW(),        -- Data caricamento
    is_deleted BOOLEAN DEFAULT FALSE,          -- Nel cestino?
    deleted_date TIMESTAMP,                     -- Quando eliminata
    blob_data BYTEA,                           -- Backup database (ridondanza)
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_photos_upload_date ON photos(upload_date DESC);
CREATE INDEX idx_photos_is_deleted ON photos(is_deleted, deleted_date);
```

### Table: audit_log (Optional)

```sql
CREATE TABLE audit_log (
    id SERIAL PRIMARY KEY,
    photo_id INTEGER REFERENCES photos(id),
    action VARCHAR(50),                        -- upload, delete, restore, download
    ip_address VARCHAR(45),
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT NOW()
);
```

---

## API Endpoints

### Photos
```
GET    /api/photos              -- Lista foto attive (paginated)
GET    /api/photos/:id          -- Dettagli singola foto
POST   /api/photos/upload      -- Upload multipart (multiplo)
DELETE /api/photos/:id          -- Soft delete (cestino)
PATCH  /api/photos/:id/restore  -- Ripristina dal cestino
DELETE /api/photos/:id/permanent-- Hard delete manuale
```

### Trash
```
GET    /api/trash               -- Lista foto nel cestino
DELETE /api/trash/empty         -- Svuota cestino manualmente
```

### Download
```
GET    /api/photos/:id/download -- Download singolo originale
GET    /api/photos/download     -- Download multiplo ZIP
```

### System
```
GET    /api/health              -- Health check
GET    /api/stats               -- Statistiche (totale foto, spazio, etc)
```

---

## Frontend Components

### Component Tree
```
App
├── PhotoGallery (Main Page)
│   ├── PhotoGrid (Griglia scorrevole)
│   │   ├── PhotoCard (Singola foto)
│   │   └── PhotoLightbox (Modal ingrandimento)
│   ├── UploadZone (Drag & drop + file picker)
│   ├── ActionBar (Toolbar: upload, download, delete)
│   └── TrashPanel (Pannello cestino)
├── TrashPage (Pagina cestino separata)
└── ErrorBoundary
```

### Component Details

**PhotoGrid**
- Responsive grid auto-columns
- Lazy loading o paginated
- Ordine cronologico (upload_date DESC)
- Loading states

**PhotoCard**
- Anteprima foto
- Nome file (truncato)
- Data caricamento
- Hover: download, delete, select checkbox

**PhotoLightbox**
- Fullscreen modal
- Navigazione frecce ← →
- Chiudi con ESC o click fuori
- Download + delete buttons
- Keyboard shortcuts

**UploadZone**
- Drag & drop area
- Click per file picker
- Multi-file selection
- Preview immediato
- Progress bar per ogni foto
- Drag enter/leave events

**ActionBar**
- Upload button
- Download selected (ZIP)
- Delete selected
- Select/deselect all
- Toggle trash view
- Stats counter (X selected)

**TrashPanel**
- Lista foto nel cestino
- Restore buttons
- Permanent delete
- Empty trash button
- Auto-delete warning

---

## User Flows

### Flow 1: Prima Visualizzazione
1. Utente apre URL
2. GET /api/photos → Lista (page 1, limit 50)
3. PhotoGrid render griglia (recenti prima)
4. Scroll → Carica pagina successiva

### Flow 2: Upload Foto
1. Trascina foto in UploadZone OPPURE click selezione
2. Preview immediato foto selezionate
3. Click "Carica" → POST /api/photos/upload
4. Progress bar per ogni foto
5. Completo → Foto appare in cima alla griglia
6. Success: "X foto caricate con successo"

### Flow 3: Visualizzazione e Navigazione
1. Click PhotoCard → PhotoLightbox opens
2. Fullscreen foto
3. → → Foto successiva
4. ← → Foto precedente
5. ESC/Click fuori → Close

### Flow 4: Download Multiplo
1. Seleziona foto (checkboxes)
2. ActionBar: "Download selected (X)"
3. Click → GET /api/photos/download?ids=1,2,3
4. Browser scarica: photos_2026-06-09.zip
5. Success: "Download completato"

### Flow 5: Eliminazione e Cestino

**Eliminazione singola:**
- Click "Delete" → Conferma → DELETE /api/photos/:id
- Foto rimossa dalla griglia
- Toast: "Foto spostata nel cestino"

**Eliminazione multipla:**
- Seleziona multiple → "Delete selected" → Conferma
- Tutte rimosse

**Recupero:**
- Toggle trash view → TrashPanel
- "Restore" → PATCH /api/photos/:id/restore
- Foto torna nella griglia

**Auto-eliminazione (30 giorni):**
- Cron job notturno (mezzanotte)
- DELETE photos WHERE is_deleted=true AND deleted_date < NOW() - 30 days
- Rimozione fisica file dal filesystem

---

## File Management

### Storage Strategy (Dual Storage)

**Filesystem Structure**
```
uploads/
├── photos/2026/06/09/
│   ├── original_1234567890_photo1.jpg
│   ├── original_1234567891_photo2.png
│   └── ...
├── trash/2026/06/09/
│   └── deleted_1234567890_photo1.jpg
└── temp/
    └── tmp_*.jpg
```

**Upload Flow**
1. Multer riceve file → uploads/temp/tmp_*.jpg
2. Validate mimetype (image/jpeg, png, gif, webp)
3. Validate size (max 50MB)
4. Rinomina: original_{timestamp}_{originalname}
5. Sposta in uploads/photos/YYYY/MM/DD/
6. DB Transaction: INSERT con blob_data
7. Cleanup temp

**Download Strategies**

*Singolo:*
- Serve da filesystem (performance)
- Fallback to blob_data se file mancante
- Headers: Content-Disposition, Content-Type

*Multiplo ZIP:*
- Fetch files da filesystem
- Create ZIP on-the-fly (archiver lib)
- Stream response
- Filename: photos_YYYY-MM-DD.zip

**Deletion Flow**
```
Soft delete:
UPDATE photos SET is_deleted=true, deleted_date=NOW()
MOVE uploads/photos/... → uploads/trash/...

Hard delete (after 30 days):
DELETE FROM photos WHERE id=?
DELETE file from uploads/trash/...
```

### Configuration
- Max file size: 50MB per photo
- Accepted mime types: image/jpeg, image/png, image/gif, image/webp
- Storage directory: uploads/
- Trash retention: 30 days
- Cron schedule: 0 0 * * * (midnight daily)

---

## Error Handling

### Client-side
- Upload failed: Toast + retry option
- Network error: Auto-retry (3x) + message
- File too large: Pre-upload validation + max size message
- Invalid format: Reject non-images immediately

### Server-side
- DB connection error: Log + 500 + client retry
- Filesystem error: Log + 500 + fallback to DB blob
- Upload validation: 400 + specific error
- Not found: 404 + client message

### Global Error Handler (Express)
```javascript
app.use((err, req, res, next) => {
  log.error(err)

  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: 'Upload error: ' + err.message })
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'File too large' })
  }

  res.status(500).json({ error: 'Internal server error' })
})
```

---

## Testing Strategy

### Backend Tests (Jest)
- Upload endpoint (single, multiple)
- Download (single, ZIP integrity)
- Delete/restore flow
- Trash auto-delete cron
- DB connection failures

### Frontend Tests (React Testing Library)
- PhotoGrid rendering
- Upload interaction (drag & drop, picker)
- PhotoCard selection
- PhotoLightbox navigation
- API client mocks

### Integration Tests
- Upload → View → Delete complete flow
- Concurrent users operations
- Large file handling (10MB+)
- ZIP download + extraction verification
- Trash auto-delete simulation

---

## Security Considerations

- **No authentication:** Accesso aperto a chiunque abbia il link
- **File type validation:** Strict whitelist on MIME types
- **File size limits:** Max 50MB per upload
- **Path traversal prevention:** Sanitize all filenames
- **SQL injection:** Parameterized queries (pg library)
- **XSS prevention:** React escaping by default
- **Rate limiting:** Consider for upload endpoint (prevent abuse)

---

## Performance Considerations

- **Database indexing:** upload_date DESC, is_deleted + deleted_date
- **Lazy loading:** Paginated grid (50 per page)
- **ZIP streaming:** Don't load entire ZIP in memory
- **Filesystem caching:** OS-level caching for repeated access
- **CDN:** Not needed (localhost only)

---

## Deployment Checklist

- [ ] Install Node.js 18+
- [ ] Setup PostgreSQL database
- [ ] Run migrations
- [ ] Configure .env (DB connection, upload limits)
- [ ] Create uploads/ directories with permissions
- [ ] Start server: node server.js
- [ ] Open browser: http://localhost:3000
- [ ] Test upload flow
- [ ] Verify cron job setup (auto-delete trash)

---

## Future Enhancements (Out of Scope for MVP)

- Authentication system (if needed)
- Photo editing (crop, rotate, filters)
- EXIF metadata extraction
- Geolocation support
- Photo albums/collections
- Sharing links with expiration
- Mobile app
- Cloud sync (S3, Google Drive)

---

## Sign-off

**Design Approved By:** User
**Date:** 2026-06-09
**Next Step:** Create implementation plan using writing-plans skill
