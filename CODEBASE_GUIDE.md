# PANDUAN STRUKTUR KODE

Ringkasan struktur codebase agar onboarding tim lebih cepat.

## Direktori utama

- `backend/` API, business logic, queue, WhatsApp engine
- `frontend/` aplikasi React
- `database/` migration SQL
- `README.md` dan dokumen operasional

## Backend

### Titik masuk

- `backend/src/app.js`
  - konfigurasi Express
  - middleware umum (CORS, security header, rate limit, audit)
  - registrasi semua route `/api/*`

- `backend/src/server.js`
  - start HTTP server + Socket.IO
  - init WhatsApp service
  - start scheduler engine
  - start janji follow-up engine
  - graceful shutdown

### Konfigurasi

- `backend/src/config/env.js` parse env
- `backend/src/config/db.js` MySQL pool
- `backend/src/config/redis.js` Redis client (opsional)

### Middleware

- `authMiddleware.js` validasi JWT
- `roleMiddleware.js` pembatasan role
- `auditLogger.js` jejak audit request
- `validate.js` + `validators.js` validasi body

### Modul

- `auth/` login/register/user management
- `nasabah/` CRUD + upload excel
- `template/` CRUD template
- `pesan/` log/stats/manual/blast/retry
- `device/` status QR/init/restart/disconnect device
- `janji-bayar/` CRUD janji + follow-up logs + retry follow-up
- `dnc/` do-not-contact list
- `scheduler/` campaign schedule CRUD + cancel
- `monitoring/` overview, health, audit logs

### Layanan

- `services/whatsapp.service.js`
  - manajemen multi-device
  - send message + fallback device
  - reconnect handling

- `services/scheduler.engine.js`
  - polling job scheduler
  - eksekusi scheduled campaign

- `services/janjiFollowup.engine.js`
  - follow-up otomatis H-1/H0/H+1
  - retry sampai 3x

### Antrean

- `queue/message.queue.js`
- `queue/workers/message.worker.js`

Jika Redis mati, service fallback ke mode direct send.

### Skrip basis data

- `src/db/migrate.js`
- `src/db/seed.js`
- `src/db/backup.js`
- `src/db/restore.js`
- `src/db/cleanup-backups.js`

## Frontend

### Kerangka aplikasi

- `frontend/src/App.jsx` route utama
- `frontend/src/layout/MainLayout.jsx` sidebar + header
- `frontend/src/index.css` theme global

### Lapisan API

- `frontend/src/services/api.js`
  - semua endpoint backend
  - axios interceptor token

### Halaman utama

- `Dashboard.jsx`
- `Nasabah.jsx`
- `UploadExcel.jsx`
- `Templates.jsx`
- `KirimPesan.jsx`
- `BlastPesan.jsx`
- `LogPengiriman.jsx`
- `JanjiBayar.jsx`
- `Scheduler.jsx`
- `DncList.jsx`
- `WhatsAppEngine.jsx`
- `Users.jsx`
- `Monitoring.jsx`

### Utilitas

- `frontend/src/utils/csv.js` export CSV helper

## Alur request standar

1. User login dan token tersimpan di `localStorage`.
2. Frontend kirim token via Axios interceptor.
3. Backend validasi di `authMiddleware`.
4. Controller panggil service.
5. Service akses DB/WhatsApp/queue.
6. Response standar: `success`, `data`, `message`.

## Catatan schema

Migration aktif di `backend/database/migrations`.
Jalankan selalu `npm run db:migrate` setelah pull update.

## Dokumen terkait

- `START_HERE.md`
- `HOW_TO_RUN.md`
- `API_DOCUMENTATION.md`
- `PROJECT_COMPLETION.md`
