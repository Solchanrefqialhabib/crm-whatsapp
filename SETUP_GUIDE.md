# PANDUAN SETUP

Panduan setup dari nol sampai siap dipakai tim.

## A. Prasyarat

- Node.js 18+
- MySQL 8+
- Redis (opsional)

Cek versi:
```bash
node -v
npm -v
mysql --version
```

## B. Setup Backend

```bash
cd backend
copy .env.example .env
# Linux/macOS: cp .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Jika backend berhasil, cek:
- `Server running on port 5000`
- `Database connected successfully`
- `WhatsApp service initialized`

## C. Setup Frontend

```bash
cd frontend
copy .env.example .env
# Linux/macOS: cp .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173`.

## D. Setup device WhatsApp

1. Buka menu `WhatsApp Engine`.
2. Klik init/restart jika perlu.
3. Scan QR dari aplikasi WhatsApp di ponsel.
4. Pastikan status jadi `ready`.

## E. Setup user tim

1. Login sebagai admin.
2. Buka `Manajemen User`.
3. Tambahkan akun staf.
4. Ubah password default admin/staf.

## F. Setup data awal

1. Upload data nasabah via `Upload Excel`.
2. Buat template default:
   - Reminder tagihan
   - Follow-up janji bayar
   - Konfirmasi pembayaran
3. Tambahkan nomor opt-out ke `DNC`.

## G. Uji alur end-to-end

1. Kirim manual ke 1 nasabah.
2. Blast ke 2-3 nasabah.
3. Cek log pengiriman + retry jika failed.
4. Buat 1 jadwal di Scheduler.
5. Buat 1 data janji bayar dan cek follow-up log.

## H. Konfigurasi performa blast (opsional)

Untuk testing cepat:
- `BLAST_MIN_DELAY_MS=5000`
- `BLAST_MAX_DELAY_MS=12000`

Untuk operasional aman (direkomendasikan):
- `BLAST_MIN_DELAY_MS=20000`
- `BLAST_MAX_DELAY_MS=45000`
- `BLAST_BREAK_EVERY=10`
- `BLAST_BREAK_MS=60000`

## I. Go-live minimum

1. Set `NODE_ENV=production`.
2. Ganti `JWT_SECRET`.
3. Ganti `ADMIN_PASSWORD`.
4. Aktifkan Redis jika volume blast besar.
5. Jalankan backend pakai PM2.
6. Jalankan backup harian DB.

## Referensi dokumen
- `PRODUCTION_CHECKLIST.md`
- `RUNBOOK_INCIDENT.md`
- `HOW_TO_RUN.md`
- `SOP_ONBOARDING_STAFF.md`
- `CHANGELOG.md`
