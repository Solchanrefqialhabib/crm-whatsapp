const pesanService = require("../service/pesan.service");

class PesanController {
  async getLogs(req, res) {
    try {
      const { page = 1, limit = 10, status, nasabah_id } = req.query;
      const result = await pesanService.getPesanLog(
        parseInt(page, 10),
        parseInt(limit, 10),
        { status, nasabah_id }
      );

      return res.json({
        success: true,
        data: result.data,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getStats(req, res) {
    try {
      const stats = await pesanService.getStats();
      return res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async sendManual(req, res) {
    try {
      const { nasabah_id, template_id, custom_message } = req.body;
      const result = await pesanService.sendManual(
        nasabah_id,
        template_id,
        custom_message
      );

      return res.status(201).json({
        success: true,
        data: result,
        message:
          result.status === "sent"
            ? "Pesan berhasil dikirim"
            : "Pesan gagal dikirim",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async blast(req, res) {
    try {
      const { nasabah_ids, template_id } = req.body;

      const campaignData = {
        nama_campaign: `Blast ${new Date().toLocaleString("id-ID")}`,
        createdBy: req.user.id,
      };

      const result = await pesanService.createBlastCampaign(
        campaignData,
        template_id,
        nasabah_ids
      );

      let message = `${result.totalNasabah} target diproses`;
      if (result.pendingCount > 0) {
        message = `${result.totalNasabah} target dimasukkan ke antrean (${result.pendingCount} pending)`;
      } else if (result.failedCount > 0) {
        message = `Blast selesai: ${result.sentCount} terkirim, ${result.failedCount} gagal`;
      } else {
        message = `Blast berhasil: ${result.sentCount} pesan terkirim`;
      }

      if (result.skippedCount > 0) {
        message += `, ${result.skippedCount} dilewati karena batas harian`;
      }
      if (result.dncSkippedCount > 0) {
        message += `, ${result.dncSkippedCount} dilewati karena DNC`;
      }

      return res.status(201).json({
        success: true,
        data: result,
        message,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async createCampaign(req, res) {
    try {
      const { nama_campaign, template_id, nasabah_ids } = req.body;
      const campaignData = {
        nama_campaign,
        createdBy: req.user.id,
      };

      const result = await pesanService.createBlastCampaign(
        campaignData,
        template_id,
        nasabah_ids
      );

      return res.status(201).json({
        success: true,
        data: result,
        message: "Campaign berhasil dibuat",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async retryLog(req, res) {
    try {
      const { id } = req.params;
      const result = await pesanService.retryLog(id);
      return res.json({
        success: true,
        data: result,
        message: "Retry pengiriman berhasil",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new PesanController();
