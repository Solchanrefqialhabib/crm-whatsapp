# CRM WhatsApp Collection System

Aplikasi CRM WhatsApp untuk tim collection/marketing:

- kelola data nasabah
- buat template pesan
- kirim manual dan blast
- jadwalkan campaign
- kelola janji bayar + follow-up otomatis
- kelola DNC/opt-out
- monitor kesehatan sistem dan audit

## Stack

Backend:
- Node.js + Express
- MySQL
- Redis (opsional, direkomendasikan)
- BullMQ
- whatsapp-web.js
- Socket.io

Frontend:
- React + Vite
- Tailwind CSS
- Axios

## Fitur aktif

- Auth JWT + role admin/staff
- CRUD nasabah + upload Excel
- CRUD template + preview placeholder
- Kirim manual + blast anti-block
- Retry log pengiriman (single + bulk)
- WhatsApp engine multi-device
- Scheduler campaign
- Janji bayar + follow-up otomatis (H-1/H0/H+1)
- DNC / opt-out list
- Monitoring overview + health + audit log
- Export CSV di halaman operasional
- Script backup/restore database

## Jalankan cepat

Backend:

```bash
cd backend
copy .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend:

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173`.

## Dokumentasi

- `START_HERE.md` - peta dokumentasi
- `QUICK_START.md` - mulai cepat
- `HOW_TO_RUN.md` - panduan operasional lengkap
- `API_DOCUMENTATION.md` - endpoint backend
- `PRODUCTION_CHECKLIST.md` - checklist go-live
- `SETUP_GUIDE.md` - panduan setup dari nol
- `OPERASIONAL_HARIAN.md` - checklist operasional harian tim
- `SOP_ONBOARDING_STAFF.md` - SOP onboarding staf
- `RUNBOOK_INCIDENT.md` - panduan penanganan insiden
- `CHANGELOG.md` - riwayat perubahan
- `CODEBASE_GUIDE.md` - peta struktur source code
- `PROJECT_COMPLETION.md` - ringkasan capaian implementasi

## Script penting backend

```bash
npm run db:migrate
npm run db:seed
npm run db:backup
npm run db:backup:cleanup
npm run db:restore -- ./backups/backup-file.json
```

## Catatan

- Set `ADMIN_USER` dan `ADMIN_PASSWORD` di `backend/.env` sebelum produksi.
- Set `JWT_SECRET` kuat sebelum produksi.
- Untuk blast volume besar, aktifkan Redis (`REDIS_ENABLED=true`).
