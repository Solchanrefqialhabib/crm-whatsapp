# CHANGELOG

Semua perubahan penting project dicatat di sini.

## [2026-03-10] - Milestone Siap Operasional

### Ditambahkan
- Modul `DNC / Opt-out` (backend + frontend)
- Modul `Scheduler Campaign` (backend + frontend)
- Engine `Janji Follow-up` otomatis H-1/H0/H+1
- Endpoint `GET /api/monitoring/health`
- Retry follow-up log dari UI janji bayar
- Bulk retry failed log pengiriman (per halaman)
- Export CSV di halaman operasional utama
- Script DB:
  - `db:backup`
  - `db:restore`
  - `db:backup:cleanup`
- PM2 config `backend/ecosystem.config.cjs`
- Dokumen `RUNBOOK_INCIDENT.md`
- Dokumen `SOP_ONBOARDING_STAFF.md`

### Diubah
- Dashboard menampilkan metrik tambahan (DNC, scheduler pending, kuota blast)
- Monitoring menampilkan health status (api/db/redis/wa)
- Template page menampilkan preview dan validasi nama unik
- Blast response lebih akurat (sent/failed/pending/skipped)
- Pengiriman WA ditingkatkan dengan fallback device + reconnect handling

### Diperbaiki
- Isu FK `device_id` pada `pesan_log` saat device tidak valid
- Error kolom legacy (`total_nasabah`, `error_message`, `nasabah_id`)
- Beberapa kasus misleading status blast

## Format versi berikutnya

Gunakan format:

```md
## [YYYY-MM-DD] - Title
### Ditambahkan
### Diubah
### Diperbaiki
### Dihapus
```
