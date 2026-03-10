# MULAI DI SINI - CRM WhatsApp Collection System

Dokumen ini adalah titik awal paling cepat untuk menjalankan dan memahami project.

## Urutan baca yang direkomendasikan

1. `QUICK_START.md`
   Jalankan aplikasi lokal dalam 10-15 menit.

2. `HOW_TO_RUN.md`
   Panduan operasional lengkap (dev + production ringan).

3. `API_DOCUMENTATION.md`
   Daftar endpoint backend yang aktif saat ini.

4. `PRODUCTION_CHECKLIST.md`
   Checklist sebelum aplikasi dipakai tim secara penuh.

5. `SOP_ONBOARDING_STAFF.md`
   Panduan 1 halaman untuk onboarding user non-teknis.

6. `OPERASIONAL_HARIAN.md`
   Checklist operasional harian ringkas untuk tim collection/marketing.

7. `RUNBOOK_INCIDENT.md`
   Panduan respons cepat saat insiden operasional.

## Master TOC per role

### Admin

1. `QUICK_START.md`
2. `SETUP_GUIDE.md`
3. `HOW_TO_RUN.md`
4. `PRODUCTION_CHECKLIST.md`
5. `RUNBOOK_INCIDENT.md`

### Staff Collection/Marketing

1. `SOP_ONBOARDING_STAFF.md`
2. `OPERASIONAL_HARIAN.md`
3. `HOW_TO_RUN.md` (bagian SOP harian/mingguan)
4. `RUNBOOK_INCIDENT.md` (saat ada gangguan)

### IT/Developer

1. `CODEBASE_GUIDE.md`
2. `API_DOCUMENTATION.md`
3. `SETUP_GUIDE.md`
4. `PROJECT_COMPLETION.md`
5. `CHANGELOG.md`

## Fitur utama yang sudah tersedia

- Auth + role (`admin`, `staff`)
- Manajemen nasabah (CRUD + upload Excel)
- Template pesan (CRUD + placeholder + preview)
- Kirim manual + blast WhatsApp
- Anti-block blast (delay, break, limit harian)
- Multi-device WhatsApp Engine
- Log pengiriman + retry per log + bulk retry
- Janji bayar (CRUD)
- Follow-up janji bayar otomatis (H-1 / H0 / H+1)
- Scheduler campaign
- DNC / opt-out list
- Monitoring, audit log, health check
- Export CSV di halaman operasional utama
- Backup / restore database script

## Perintah cepat

Backend:

```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Buka: `http://localhost:5173`

## Catatan penting

- File env backend: `backend/.env`
- File env frontend: `frontend/.env` (atau `frontend/.env.local`)
- Endpoint health backend: `GET /api/monitoring/health` (butuh login + role `admin`)
- Default admin dibaca dari env: `ADMIN_USER` / `ADMIN_PASSWORD`

## Dokumen lain yang disarankan

- `README.md` untuk overview project
- `CODEBASE_GUIDE.md` untuk struktur source code
- `PROJECT_COMPLETION.md` untuk ringkasan progres
- `CHANGELOG.md` untuk riwayat perubahan
