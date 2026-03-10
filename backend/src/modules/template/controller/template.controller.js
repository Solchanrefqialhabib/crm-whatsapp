const templateService = require("../service/template.service");

class TemplateController {
  async getAll(req, res) {
    try {
      const data = await templateService.getAllTemplates();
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

  async getById(req, res) {
    try {
      const data = await templateService.getTemplateById(req.params.id);
      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  async create(req, res) {
    try {
      const userId = req.user.id;
      const result = await templateService.createTemplate(req.body, userId);
      return res.status(201).json({
        success: true,
        data: result,
        message: "Template berhasil dibuat",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async update(req, res) {
    try {
      const result = await templateService.updateTemplate(req.params.id, req.body);
      return res.json({
        success: true,
        data: result,
        message: "Template berhasil diupdate",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async delete(req, res) {
    try {
      const result = await templateService.deleteTemplate(req.params.id);
      return res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new TemplateController();