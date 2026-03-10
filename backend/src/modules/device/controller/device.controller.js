const whatsappService = require("../../../services/whatsapp.service");

class DeviceController {
  async getStatuses(req, res) {
    try {
      const data = whatsappService.getAllStatuses();
      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getQr(req, res) {
    try {
      const qrData = whatsappService.getFirstQr();
      return res.json({
        success: true,
        data: qrData,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async initDevice(req, res) {
    try {
      const { deviceId } = req.params;
      const data = whatsappService.initClient(deviceId);
      return res.json({
        success: true,
        data,
        message: `Device ${deviceId} diinisialisasi`,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async restartDevice(req, res) {
    try {
      const { deviceId } = req.params;
      const data = await whatsappService.restartClient(deviceId);
      return res.json({
        success: true,
        data,
        message: `Device ${deviceId} direstart`,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async disconnectDevice(req, res) {
    try {
      const { deviceId } = req.params;
      const data = await whatsappService.disconnectClient(deviceId);
      return res.json({
        success: true,
        data,
        message: `Device ${deviceId} dihentikan`,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new DeviceController();
