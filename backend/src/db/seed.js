const db = require("../config/db");
const authService = require("../modules/auth/service/auth.service");

async function seed() {
  try {
    await authService.ensureAdmin();

    const defaultTemplates = [
      {
        nama: "Reminder Tagihan Halus",
        isi: "Halo {nama}, kami mengingatkan tagihan Anda sebesar Rp{tagihan}. Mohon konfirmasi rencana pembayaran Anda. Terima kasih.",
      },
      {
        nama: "Follow Up Janji Bayar",
        isi: "Halo {nama}, menindaklanjuti janji pembayaran Anda. Mohon update status pembayaran hari ini agar kami bisa bantu prosesnya.",
      },
      {
        nama: "Konfirmasi Pembayaran",
        isi: "Halo {nama}, jika pembayaran sudah dilakukan, mohon kirim bukti pembayaran agar kami update status tagihan Anda.",
      },
      {
        nama: "Penawaran Restrukturisasi",
        isi: "Halo {nama}, jika Anda mengalami kendala pembayaran tagihan Rp{tagihan}, kami siap bantu opsi keringanan. Balas pesan ini untuk diskusi.",
      },
      {
        nama: "Reminder Jatuh Tempo",
        isi: "Halo {nama}, ini pengingat jatuh tempo pembayaran Anda pada {tanggal}. Total kewajiban saat ini Rp{tagihan}.",
      },
    ];

    for (const tpl of defaultTemplates) {
      const [existing] = await db.query(
        "SELECT id FROM templates WHERE nama_template = ? LIMIT 1",
        [tpl.nama]
      );

      if (existing.length === 0) {
        await db.query(
          "INSERT INTO templates (nama_template, isi, created_by) VALUES (?, ?, ?)",
          [tpl.nama, tpl.isi, 1]
        );
        console.log(`seed template: ${tpl.nama}`);
      }
    }

    console.log("seed completed");
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

seed();
