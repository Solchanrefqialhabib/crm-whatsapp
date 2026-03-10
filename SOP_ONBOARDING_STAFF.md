# SOP ONBOARDING STAF

Panduan cepat onboarding user non-teknis (tim collection/marketing).

## 1) Tujuan

Agar staf baru bisa menggunakan sistem dengan aman dalam 30-60 menit.

## 2) Akses awal

1. Admin membuat akun di `Manajemen User`.
2. Staf login ke `http://localhost:5173`.
3. Staf wajib ganti password saat pertama kali login.

## 3) Alur kerja harian staf

1. Buka `Dashboard` dan lihat ringkasan target.
2. Cek `Nasabah` untuk data terbaru.
3. Pilih salah satu:
   - `Kirim Pesan` untuk 1 nasabah
   - `Blast Pesan` untuk banyak nasabah
   - `Scheduler` untuk jadwal kirim
4. Pantau hasil di `Log Pengiriman`.
5. Update status di `Janji Bayar` jika ada komitmen nasabah.
6. Tambahkan nomor opt-out ke `DNC` jika nasabah minta berhenti dihubungi.

## 4) Aturan penting operasional

- Jangan kirim pesan ke nomor di DNC.
- Gunakan template resmi (hindari pesan bebas tanpa persetujuan).
- Jangan blast beruntun tanpa cek status device.
- Jika banyak failed, hentikan blast sementara dan lapor admin.

## 5) Checklist sebelum blast

- [ ] Device WhatsApp status `ready`
- [ ] Template sudah benar
- [ ] Target nasabah benar
- [ ] DNC sudah dicek
- [ ] Kuota blast harian masih tersedia

## 6) Jika ada masalah

- Lihat `Log Pengiriman` untuk error detail.
- Coba retry untuk pesan failed yang valid.
- Jika error massal, ikuti `RUNBOOK_INCIDENT.md`.
- Laporkan ke admin/IT dengan bukti:
  - waktu kejadian
  - jumlah pesan terdampak
  - screenshot error

## 7) Batasan role staf

- Staf tidak boleh mengelola user admin.
- Staf tidak boleh ubah konfigurasi backend.
- Aksi sensitif tetap melalui admin.

## 8) Dokumen referensi

- `HOW_TO_RUN.md`
- `RUNBOOK_INCIDENT.md`
- `API_DOCUMENTATION.md` (untuk tim teknis)
