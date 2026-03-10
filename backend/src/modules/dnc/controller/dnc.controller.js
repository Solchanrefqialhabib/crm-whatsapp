const dncService = require("../service/dnc.service");

class DncController {
  async getAll(req, res) {
    try {
      const { search = "" } = req.query;
      const data = await dncService.getAll(search);
      return res.json({ success: true, data });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async create(req, res) {
    try {
      const result = await dncService.add({
        nomor: req.body.nomor,
        reason: req.body.reason,
        createdBy: req.user?.id || null,
      });
      return res.status(201).json({
        success: true,
        data: result,
        message: "Nomor masuk DNC",
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  async remove(req, res) {
    try {
      const result = await dncService.remove(req.params.id);
      return res.json({ success: true, message: result.message });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }
}

module.exports = new DncController();

