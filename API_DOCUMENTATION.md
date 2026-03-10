# DOKUMENTASI API

URL dasar:

```
http://localhost:5000/api
```

Semua endpoint (kecuali root `/`) butuh header:

```
Authorization: Bearer <token>
```

## 1) Auth

- `POST /auth/login`
- `POST /auth/register` (admin)
- `GET /auth/users`
- `PUT /auth/users/:id` (admin)
- `DELETE /auth/users/:id` (admin)
- `POST /auth/change-password`

## 2) Nasabah

- `GET /nasabah?page=&limit=&search=`
- `GET /nasabah/:id`
- `POST /nasabah`
- `PUT /nasabah/:id`
- `DELETE /nasabah/:id`
- `POST /nasabah/upload` (multipart field: `file`)

## 3) Templates

- `GET /templates`
- `GET /templates/:id`
- `POST /templates`
- `PUT /templates/:id`
- `DELETE /templates/:id`

Payload create/update template:

```json
{
  "nama_template": "Reminder Tagihan",
  "isi": "Halo {nama}, tagihan Anda Rp{tagihan}"
}
```

Placeholder tersedia: `{nama}`, `{nomor}`, `{tagihan}`, `{tanggal}`.

## 4) Pesan

- `GET /pesan/logs?page=&limit=&status=&nasabah_id=`
- `GET /pesan/stats`
- `POST /pesan/send-manual`
- `POST /pesan/blast`
- `POST /pesan/campaign`
- `POST /pesan/logs/:id/retry`

Payload `send-manual`:

```json
{
  "nasabah_id": 1,
  "template_id": 2,
  "custom_message": null
}
```

Payload `blast`:

```json
{
  "template_id": 2,
  "nasabah_ids": [1, 2, 3]
}
```

## 5) Devices (WhatsApp Engine)

- `GET /devices`
- `GET /devices/qr`
- `POST /devices/:deviceId/init` (admin)
- `POST /devices/:deviceId/restart` (admin)
- `POST /devices/:deviceId/disconnect` (admin)

## 6) Janji Bayar

- `GET /janji-bayar?page=&limit=&status=&nasabah_id=`
- `POST /janji-bayar`
- `PUT /janji-bayar/:id`
- `DELETE /janji-bayar/:id`
- `GET /janji-bayar/followup-logs?page=&limit=&status=`
- `POST /janji-bayar/followup-logs/:id/retry`

Payload create/update janji bayar:

```json
{
  "nasabah_id": 1,
  "tanggal_janji": "2026-03-12",
  "status": "pending",
  "catatan": "Konfirmasi via WA"
}
```

## 7) DNC / Opt-out

- `GET /dnc?search=`
- `POST /dnc`
- `DELETE /dnc/:id`

Payload `POST /dnc`:

```json
{
  "nomor": "6281234567890",
  "reason": "Minta stop kontak"
}
```

## 8) Scheduler

- `GET /scheduler?status=`
- `POST /scheduler`
- `POST /scheduler/:id/cancel`

Payload `POST /scheduler`:

```json
{
  "nama_campaign": "Blast Pagi",
  "template_id": 2,
  "scheduled_at": "2026-03-10T09:30",
  "nasabah_ids": [1, 2, 3]
}
```

## 9) Monitoring (admin)

- `GET /monitoring/overview`
- `GET /monitoring/health`
- `GET /monitoring/audit-logs?page=&limit=`

## Format respons umum

Sukses:

```json
{
  "success": true,
  "data": {},
  "message": "optional"
}
```

Gagal:

```json
{
  "success": false,
  "message": "Pesan error"
}
```

## HTTP status umum

- `200` sukses
- `201` created
- `400` validasi/logic error
- `401` unauthorized
- `403` forbidden
- `404` not found
- `500` server error

## Dokumen terkait

- `START_HERE.md`
- `HOW_TO_RUN.md`
- `SETUP_GUIDE.md`
- `RUNBOOK_INCIDENT.md`
