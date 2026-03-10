# RUNBOOK INSIDEN

Panduan respons cepat saat terjadi gangguan operasional.

## 1) Blast banyak gagal

Gejala:
- Banyak status `failed` di `Log Pengiriman`
- Error umum: `evaluate`, `Device tidak ready`, `Connection is closed`

Langkah:
1. Buka `WhatsApp Engine`, cek status device.
2. Restart device yang bermasalah.
3. Scan ulang QR jika perlu.
4. Cek `Monitoring > Health` (DB/Redis/WA).
5. Retry log failed (single/bulk).
6. Jika masih gagal, hentikan blast baru sementara.

## 2) Backend tidak bisa akses DB

Gejala:
- Health `database=down`
- API error 500 terkait query

Langkah:
1. Cek service MySQL aktif.
2. Verifikasi `backend/.env` (`DB_*`).
3. Jalankan `npm run db:migrate`.
4. Restart backend.
5. Jika data korup, restore dari backup terakhir.

## 3) Redis down (queue tidak jalan)

Gejala:
- Health `redis=down`
- Log backend: redis connection refused

Langkah:
1. Start Redis service.
2. Restart backend.
3. Jika belum bisa, set `REDIS_ENABLED=false` sementara (fallback direct send).
4. Turunkan volume blast sampai Redis pulih.

## 4) Login gagal untuk semua user

Gejala:
- Semua user mendapat 401/invalid login

Langkah:
1. Cek backend hidup.
2. Cek time/date server sinkron.
3. Cek `JWT_SECRET` tidak berubah mendadak.
4. Reset password user admin dari DB jika perlu.

## 5) Data salah/hilang karena human error

Langkah:
1. Stop proses blast/scheduler sementara.
2. Backup kondisi saat ini (`npm run db:backup`).
3. Restore backup terakhir yang valid (`npm run db:restore -- <file>`).
4. Verifikasi data kritikal.
5. Aktifkan sistem kembali.

## 6) Eskalasi

Eskalasi jika:
- >30% pesan gagal dalam 30 menit
- DB down >15 menit
- Tidak ada device WA ready >15 menit
- Error keamanan/auth anomali

Catat insiden:
- Waktu kejadian
- Dampak
- Error utama
- Tindakan yang sudah dilakukan
- Hasil akhir

## 7) Checklist pasca-insiden

1. Ekspor log pengiriman dan audit log.
2. Ringkas root cause.
3. Tentukan preventive action.
4. Update SOP jika ada perubahan prosedur.

## 8) Referensi

- `HOW_TO_RUN.md`
- `API_DOCUMENTATION.md`
- `SOP_ONBOARDING_STAFF.md`
