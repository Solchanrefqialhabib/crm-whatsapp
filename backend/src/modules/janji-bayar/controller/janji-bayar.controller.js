const janjiBayarService = require("../service/janji-bayar.service");

class JanjiBayarController {
  async getAll(req, res) {
    try {
      const { page = 1, limit = 20, status = "", nasabah_id = "" } = req.query;
      const result = await janjiBayarService.getAll(page, limit, { status, nasabah_id });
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
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async getFollowupLogs(req, res) {
    try {
      const { page = 1, limit = 20, status = "" } = req.query;
      const result = await janjiBayarService.getFollowupLogs(page, limit, status);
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
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async create(req, res) {
    try {
      const result = await janjiBayarService.create(req.body);
      return res.status(201).json({
        success: true,
        data: result,
        message: "Janji bayar berhasil dibuat",
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  async update(req, res) {
    try {
      const result = await janjiBayarService.update(req.params.id, req.body);
      return res.json({
        success: true,
        data: result,
        message: "Janji bayar berhasil diperbarui",
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  async remove(req, res) {
    try {
      const result = await janjiBayarService.remove(req.params.id);
      return res.json({ success: true, message: result.message });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  async retryFollowupLog(req, res) {
    try {
      const result = await janjiBayarService.retryFollowupLog(req.params.id);
      return res.json({
        success: true,
        data: result,
        message: "Retry follow-up berhasil",
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }
}

module.exports = new JanjiBayarController();
