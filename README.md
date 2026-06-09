# 📸 Photo Gallery

Sistema di condivisione foto personale per gruppi ristretti (1-3 persone). Accesso libero tramite link, nessuna autenticazione.

## ✨ Caratteristiche

- ✅ Upload multiplo (drag & drop + selezione file)
- ✅ Visualizzazione griglia con scroll infinito
- ✅ Download singolo e multiplo (ZIP)
- ✅ Eliminazione con cestino
- ✅ Auto-pulizia cestino (30 giorni)
- ✅ Storage doppio (filesystem + database BLOB)
- ✅ Nessuna autenticazione richiesta

## 🛠️ Tecnologie

- **Backend:** Node.js, Express, PostgreSQL, TypeScript
- **Frontend:** React, Vite, Axios
- **Storage:** Filesystem + Database BLOB

## 📋 Prerequisiti

- Node.js 18+ installato
- PostgreSQL installato e configurato
- Database `photo_gallery` creato

## 🚀 Avvio Rapido

### 1. Installazione

```bash
cd photo-gallery
npm run install:all
```

Questo installerà sia backend che frontend.

### 2. Configurazione Database

Il database `photo_gallery` deve essere già creato in PostgreSQL.

Verifica il file `.env` contiene le tue credenziali PostgreSQL:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=photo_gallery
DB_USER=postgres
DB_PASSWORD=your_password
```

### 3. Migrazioni Database

Se non già eseguito, crea le tabelle in pgAdmin:

1. Apri pgAdmin
2. Connettiti al server PostgreSQL
3. Seleziona il database `photo_gallery`
4. Clicca **Tools** → **Query Tool**
5. Esegui le query SQL nella cartella `migrations/`

### 4. Avvio Server

```bash
npm run dev
```

Questo avvierà:
- Backend su http://localhost:3000
- Frontend su http://localhost:5173

### 5. Usa l'Applicazione

Apri il browser su **http://localhost:5173**

## 📖 Utilizzo

### Upload Foto
1. Trascina le foto nella zona upload
2. Oppure clicca per selezionare file
3. Clicca "Carica X foto"

### Visualizzazione
- **Scroll infinito** per caricare altre foto
- **Click su foto** per ingrandire
- **Frecce ← →** per navigare
- **ESC** per chiudere

### Download
- **Singolo:** Bottone ⬇ su ogni foto
- **Multiplo:** Seleziona foto → "Download selected" → ZIP

### Cestino
1. Elimina una foto → va nel cestino
2. Bottone "Cestino" → vedi foto eliminate
3. "Ripristina" → recupera foto
4. Auto-eliminazione dopo 30 giorni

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

## 🔧 Configurazione

Variabili `.env`:

```env
PORT=3000                        # Porta backend
MAX_FILE_SIZE=52428800          # 50MB max upload
TRASH_RETENTION_DAYS=30         # Giorni auto-delete
ACCEPTED_MIME_TYPES=image/jpeg,image/png,image/gif,image/webp
```

## 🐛 Risoluzione Problemi

### Database non si connette
```bash
# Verifica PostgreSQL attivo
pg_ctl status

# Test connessione
psql -h localhost -U postgres -d photo_gallery
```

### Upload fallito
- Controlla dimensione max (50MB)
- Verifica formato (JPG, PNG, GIF, WebP)
- Controlla spazio disco su `uploads/`

### Foto non appaiono
```bash
# Controlla logs
tail -f logs/combined.log

# Verifica uploads
ls uploads/photos/
```

### Porta già in uso
Cambia `PORT` in `.env` oppure:
```bash
# Trova processo sulla porta 3000
netstat -ano | findstr :3000
```

## 🔒 Sicurezza

- ⚠️ **Nessuna autenticazione** (accesso aperto)
- ✅ Validazione file type
- ✅ Validazione dimensione
- ✅ SQL injection protection
- ✅ Path traversal protection

## ⚡ Performance

- Ottimizzato per 100-1000 foto
- 50 foto per pagina
- Indici database ottimizzati
- Lazy loading griglia

## 📝 License

MIT

## 🆘 Supporto

Per problemi, verifica i log in `logs/combined.log`.
