# MULAI CEPAT

Panduan paling cepat untuk menjalankan aplikasi di lokal.

## 1) Prasyarat

- Node.js 18+
- MySQL 8+
- Redis opsional (disarankan untuk queue blast)

## 2) Setup Backend

```bash
cd backend

# salin env
copy .env.example .env
# atau di Linux/macOS: cp .env.example .env

npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Backend aktif di `http://localhost:5000`.

Jika pertama kali, login admin default otomatis dibuat dari env:

- `ADMIN_USER` (default di `.env.example`: `admin`)
- `ADMIN_PASSWORD` (default di `.env.example`: `change-this-password`)

Disarankan langsung ganti `ADMIN_PASSWORD` sebelum dipakai tim.

## 3) Setup Frontend

```bash
cd frontend

# salin env
copy .env.example .env
# atau di Linux/macOS: cp .env.example .env

npm install
npm run dev
```

Frontend aktif di `http://localhost:5173`.

## 4) Login

Buka `http://localhost:5173`, lalu login dengan akun admin dari env backend.

## 5) Alur tes minimum

1. Buka `WhatsApp Engine`, pastikan minimal 1 device status `ready`.
2. Upload 1 file Excel nasabah di `Upload Excel`.
3. Buat 1 template di `Template Pesan`.
4. Coba `Kirim Pesan` manual ke 1 nasabah.
5. Coba `Blast Pesan` ke 2-3 nasabah.
6. Cek `Log Pengiriman`.

## 6) Kalau Redis belum jalan

Aplikasi tetap berjalan, tapi queue blast fallback ke mode direct (lebih lambat untuk volume besar).

## 7) Perintah penting

```bash
# backend
cd backend
npm run db:backup
npm run db:backup:cleanup
npm run db:restore -- ./backups/backup-YYYY-MM-DD_HH-mm-ss.json

# frontend build produksi
cd frontend
npm run build
```

## 8) Dokumen terkait

- `START_HERE.md`
- `HOW_TO_RUN.md`
- `SETUP_GUIDE.md`
- `PRODUCTION_CHECKLIST.md`
