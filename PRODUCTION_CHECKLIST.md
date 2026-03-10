# CHECKLIST PRODUKSI

## 1) Lingkungan
- Set `NODE_ENV=production`.
- Ganti `JWT_SECRET` dengan secret kuat.
- Verifikasi `ADMIN_USER` dan ganti `ADMIN_PASSWORD` kuat.
- Verifikasi `SESSION_PATH` dan `UPLOAD_PATH` ke folder yang benar.

## 2) Basis data
- Jalankan `npm run db:migrate`.
- Jalankan `npm run db:seed` untuk template default.
- Pastikan backup harian untuk database.
- Jalankan backup manual kapan pun dibutuhkan:
  - `cd backend`
  - `npm run db:backup`
- Cleanup backup lama:
  - `npm run db:backup:cleanup`
- Pulihkan dari backup (hati-hati, akan menimpa data saat ini):
  - `npm run db:restore -- ./backups/backup-YYYY-MM-DD_HH-mm-ss.json`

## 3) Antrean dan WhatsApp
- Aktifkan Redis (`REDIS_ENABLED=true`) untuk blast skala besar.
- Verifikasi minimal 1 device WhatsApp status `ready`.
- Monitor `pesan_log` (pending/sent/failed) setelah blast.

## 4) Security
- Atur `FRONTEND_URL` ke domain resmi frontend.
- Gunakan reverse proxy HTTPS (Nginx/Caddy/Cloudflare).
- Sesuaikan rate-limit env:
  - `API_RATE_LIMIT_*`
  - `AUTH_RATE_LIMIT_*`

## 5) Operasional Tim
- Buat akun admin/staf via menu `Manajemen User`.
- Siapkan template pesan resmi (pengingat/follow-up/konfirmasi).
- Definisikan SOP:
  - format file Excel
  - jam blast
  - handling pesan gagal
  - audit akses user

## 6) Manajer proses (PM2)
- Jalankan backend dengan PM2:
  - `cd backend`
  - `pm2 start ecosystem.config.cjs`
  - `pm2 save`
  - `pm2 startup`
- Monitor proses:
  - `pm2 status`
  - `pm2 logs crm-whatsapp-backend`

## 7) Referensi

- `HOW_TO_RUN.md`
- `RUNBOOK_INCIDENT.md`
- `SOP_ONBOARDING_STAFF.md`
