# CARA MENJALANKAN

Panduan operasional harian (ringkas) untuk menjalankan sistem.

## 1) Menjalankan layanan

### Backend
```bash
cd backend
copy .env.example .env
# Linux/macOS: cp .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

### Frontend
```bash
cd frontend
copy .env.example .env
# Linux/macOS: cp .env.example .env
npm install
npm run dev
```

Akses aplikasi: `http://localhost:5173`

## 2) Konfigurasi minimum

### Backend env (`backend/.env`)
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`
- `ADMIN_USER`, `ADMIN_PASSWORD`
- `FRONTEND_URL`
- `WA_DEVICES`
- `BLAST_DAILY_LIMIT`, `BLAST_MIN_DELAY_MS`, `BLAST_MAX_DELAY_MS`, `BLAST_BREAK_EVERY`, `BLAST_BREAK_MS`
- `REDIS_ENABLED`, `REDIS_HOST`, `REDIS_PORT`
- `SCHEDULER_POLL_MS`
- `JANJI_FOLLOWUP_ENABLED`, `JANJI_FOLLOWUP_POLL_MS`

### Frontend env (`frontend/.env`)
- `VITE_API_URL=http://localhost:5000/api`

## 3) Login pertama

Gunakan akun admin dari env backend:
- Username: `ADMIN_USER`
- Password: `ADMIN_PASSWORD`

Jika masih memakai `.env.example`, default password adalah `change-this-password`.

## 4) Checklist operasional sebelum kirim pesan

1. Cek `Monitoring > Health` status.
2. Cek `WhatsApp Engine` minimal 1 device `ready`.
3. Pastikan data nasabah valid (nomor format WA).
4. Pastikan template final sudah benar.
5. Cek DNC untuk nomor opt-out.

## 5) SOP tim collection

### SOP Harian
1. Buka dashboard dan cek metrik utama.
2. Review `Log Pengiriman` (failed/pending).
3. Jalankan retry untuk failed yang valid.
4. Update `Janji Bayar` dari hasil komunikasi.
5. Cek `Scheduler` untuk campaign hari ini.
6. Catat nomor opt-out ke `DNC`.

### SOP Mingguan
1. Export CSV dari:
   - Log Pengiriman
   - Janji Follow-up
   - DNC
   - Scheduler
2. Evaluasi template dengan failure rate tinggi.
3. Cleanup data backup lama (`db:backup:cleanup`).
4. Review audit log user admin/staf.

## 6) Backup dan pemulihan

### Backup
```bash
cd backend
npm run db:backup
```

### Cleanup backup
```bash
npm run db:backup:cleanup
```

### Restore
```bash
npm run db:restore -- ./backups/backup-YYYY-MM-DD_HH-mm-ss.json
```

## 7) PM2 (production ringan)

```bash
cd backend
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
pm2 status
```

## 8) Troubleshooting cepat

- Login gagal: cek `ADMIN_USER` / `ADMIN_PASSWORD` lalu restart backend.
- Blast lambat: cek `BLAST_*` delay dan status Redis.
- Error WA `evaluate`: restart device dan scan QR ulang.
- 401 frontend: logout-login ulang, cek `VITE_API_URL`.
- Error DB: cek env DB + jalankan `npm run db:migrate`.

## 9) Penanganan insiden

Jika ada gangguan operasional, ikuti dokumen:
- `RUNBOOK_INCIDENT.md`

## 10) Dokumen terkait

- `START_HERE.md` (peta dokumentasi)
- `SETUP_GUIDE.md` (panduan setup dari nol)
- `API_DOCUMENTATION.md` (endpoint backend)
- `OPERASIONAL_HARIAN.md` (checklist kerja harian tim)
- `SOP_ONBOARDING_STAFF.md` (onboarding user non-teknis)
- `CHANGELOG.md` (riwayat perubahan)
