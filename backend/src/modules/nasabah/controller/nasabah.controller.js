const nasabahService = require("../service/nasabah.service");
const xlsx = require("xlsx");

class NasabahController {
  async getAllNasabah(req, res) {
    try {
      const { page = 1, limit = 10, search = "" } = req.query;

      const result = await nasabahService.getAllNasabah(
        parseInt(page),
        parseInt(limit),
        search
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

  async getNasabahById(req, res) {
    try {
      const { id } = req.params;
      const nasabah = await nasabahService.getNasabahById(id);

      return res.json({
        success: true,
        data: nasabah,
      });
    } catch (error) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  async createNasabah(req, res) {
    try {
      const nasabah = await nasabahService.createNasabah(req.body);

      return res.status(201).json({
        success: true,
        data: nasabah,
        message: "Nasabah berhasil dibuat",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async updateNasabah(req, res) {
    try {
      const { id } = req.params;
      const nasabah = await nasabahService.updateNasabah(id, req.body);

      return res.json({
        success: true,
        data: nasabah,
        message: "Nasabah berhasil diubah",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteNasabah(req, res) {
    try {
      const { id } = req.params;
      const result = await nasabahService.deleteNasabah(id);

      return res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  async uploadExcel(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "File tidak ditemukan",
        });
      }

      const filePath = req.file.path;
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = xlsx.utils.sheet_to_json(worksheet);

      const result = await nasabahService.importFromExcel(data);

      return res.json({
        success: true,
        data: result,
        message: result.message,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getAll(req, res) {
    try {
      const data = await nasabahService.getAllNasabah();
      return res.json({
        success: true,
        data: data.data,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async create(req, res) {
    try {
      const result = await nasabahService.createNasabah(req.body);

      return res.status(201).json({
        success: true,
        data: result,
        message: "Nasabah berhasil ditambahkan",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new NasabahController();