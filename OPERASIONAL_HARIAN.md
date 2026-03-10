# OPERASIONAL HARIAN

Checklist singkat ini dipakai tim collection/marketing untuk operasional harian tanpa harus membuka dokumen panjang.

## 1) Checklist sebelum mulai kerja (5 menit)

- [ ] Login ke aplikasi `http://localhost:5173`
- [ ] Cek `Dashboard` (total target, sent, failed, janji bayar)
- [ ] Cek `WhatsApp Engine` minimal 1 device status `ready`
- [ ] Cek `Monitoring > Health` semua status utama `up/connected`

Jika ada komponen merah/down, ikuti `RUNBOOK_INCIDENT.md` dulu sebelum kirim pesan.

## 2) Checklist sebelum kirim pesan

- [ ] Data nasabah valid (nomor WA benar)
- [ ] Template yang dipakai sudah final
- [ ] Nomor target tidak ada di DNC / opt-out
- [ ] Kuota blast harian masih tersedia
- [ ] Delay anti-block aktif (sesuai env backend)

## 3) Alur kerja harian (urut rekomendasi)

1. Review data baru di `Nasabah` / `Upload Excel`.
2. Pilih metode kirim:
   - `Kirim Pesan` untuk individual
   - `Blast Pesan` untuk batch
   - `Scheduler` untuk kirim terjadwal
3. Pantau hasil di `Log Pengiriman`.
4. Jalankan retry hanya untuk log failed yang valid.
5. Update komitmen nasabah di `Janji Bayar`.
6. Tambahkan nomor yang minta stop kontak ke `DNC`.

## 4) Checklist akhir hari (10 menit)

- [ ] Cek total sent/failed hari ini
- [ ] Tindak lanjut failed yang bisa di-retry
- [ ] Pastikan janji bayar hari ini sudah ter-update statusnya
- [ ] Catat kendala operasional untuk admin/IT

## 5) Checklist mingguan

- [ ] Export CSV dari: Log Pengiriman, Janji Bayar, DNC, Scheduler
- [ ] Review template dengan failure rate tinggi
- [ ] Review audit log user (oleh admin)
- [ ] Jalankan cleanup backup lama (`npm run db:backup:cleanup`) oleh admin/IT

## 6) Batas aman operasional

- Jangan blast besar saat device tidak stabil.
- Jangan kirim ke nomor DNC.
- Jika gagal massal, hentikan blast baru sementara.
- Eskalasi ke admin/IT jika:
  - gagal >30% dalam 30 menit
  - device `ready` tidak tersedia >15 menit
  - database/redis down

## 7) Dokumen pendukung

- `HOW_TO_RUN.md`
- `SOP_ONBOARDING_STAFF.md`
- `RUNBOOK_INCIDENT.md`
- `PRODUCTION_CHECKLIST.md`
