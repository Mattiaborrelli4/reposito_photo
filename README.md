# 📸 Photo Gallery

Personal photo sharing system for small groups (1-3 people). Free access via link, no authentication required.

## ✨ Features

- ✅ Multiple upload (global drag & drop + file selection)
- ✅ Professional UI with SVG icons
- ✅ Grid view with infinite scroll
- ✅ Single and bulk download (ZIP)
- ✅ Trash with auto-cleanup (30 days)
- ✅ Dual storage (filesystem + database BLOB)
- ✅ No authentication required
- ✅ Responsive design (mobile-friendly)
- ✅ English interface (no translation issues)

## 🛠️ Tech Stack

- **Backend:** Node.js, Express, PostgreSQL
- **Frontend:** React, Vite, TypeScript, Axios
- **Storage:** Filesystem + Database BLOB
- **UI:** Custom responsive design with SVG icons

## 📋 Prerequisites

- Node.js 18+ installed
- PostgreSQL installed and configured
- Database `photo_gallery` created

## 🚀 Quick Start

### 1. Installation

```bash
cd photo-gallery
npm run install:all
```

This will install both backend and frontend.

### 2. Database Setup

The `photo_gallery` database must be created in PostgreSQL.

Verify your `.env` file contains your PostgreSQL credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=photo_gallery
DB_USER=postgres
DB_PASSWORD=your_password
```

### 3. Database Migrations

If not already done, create tables in pgAdmin:

1. Open pgAdmin
2. Connect to PostgreSQL server
3. Select `photo_gallery` database
4. Click **Tools** → **Query Tool**
5. Run SQL queries in `migrations/` folder

### 4. Start Server

```bash
npm run dev
```

This will start:
- Backend on http://localhost:3000
- Frontend on http://localhost:5173

### 5. Use the Application

Open browser at **http://localhost:5173**

## 📖 Usage

### Upload Photos
1. Drag photos anywhere in the window (global drag & drop)
2. Or click "Add" button → select files
3. Click "Upload X photos"

### View Photos
- **Infinite scroll** to load more photos
- **Click photo** to zoom
- **Arrow keys ← →** to navigate
- **ESC** to close

### Download
- **Single:** Click ⬇ button on each photo
- **Bulk:** Select photos → "Download selected" → ZIP

### Trash
1. Delete photo → moves to trash
2. Click "Trash" button → view deleted photos
3. "Restore" → recover photo
4. Auto-deletion after 30 days

## 📁 Struttura Progetto

```
photo-gallery/
├── backend/              # Node.js backend
│   ├── config/           # Database, upload config
│   ├── controllers/      # Photo, Trash controllers
│   ├── middleware/       # Upload validation, errors
│   ├── models/           # Photo model
│   ├── routes/           # API endpoints
│   ├── services/         # File system, trash cleanup
│   └── utils/            # Logger, validators
├── frontend/            # React frontend
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── services/     # API client
│   │   └── utils/        # Validators
├── migrations/          # Database migrations
├── uploads/             # Photo storage
├── logs/                # Application logs
├── server.js            # Entry point
└── package.json         # Dependencies
```

## 🔧 Configuration

`.env` variables:

```env
PORT=3000                        # Backend port
MAX_FILE_SIZE=52428800          # 50MB max upload
TRASH_RETENTION_DAYS=30         # Auto-delete days
ACCEPTED_MIME_TYPES=image/jpeg,image/png,image/gif,image/webp
```

## 🐛 Troubleshooting

### Database won't connect
```bash
# Check PostgreSQL active
pg_ctl status

# Test connection
psql -h localhost -U postgres -d photo_gallery
```

### Upload failed
- Check max size (50MB)
- Verify format (JPG, PNG, GIF, WebP)
- Check disk space on `uploads/`

### Photos not showing
```bash
# Check logs
tail -f logs/combined.log

# Verify uploads
ls uploads/photos/
```

### Port already in use
Change `PORT` in `.env` or:
```bash
# Find process on port 3000
netstat -ano | findstr :3000
```

## 🔒 Security

- ⚠️ **No authentication** (open access)
- ✅ File type validation
- ✅ File size validation
- ✅ SQL injection protection
- ✅ Path traversal protection

## ⚡ Performance

- Optimized for 100-1000 photos
- 50 photos per page
- Optimized database indexes
- Lazy loading grid

## 📝 License

MIT

## 🆘 Support

For issues, check logs in `logs/combined.log`.
