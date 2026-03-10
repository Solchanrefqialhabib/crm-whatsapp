const schedulerService = require("../service/scheduler.service");

class SchedulerController {
  async getAll(req, res) {
    try {
      const { status = "" } = req.query;
      const data = await schedulerService.getAll(status);
      return res.json({ success: true, data });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async create(req, res) {
    try {
      const result = await schedulerService.create(req.body, req.user?.id);
      return res.status(201).json({
        success: true,
        data: result,
        message: "Jadwal blast berhasil dibuat",
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  async cancel(req, res) {
    try {
      const result = await schedulerService.cancel(req.params.id);
      return res.json({ success: true, message: result.message });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }
}

module.exports = new SchedulerController();

