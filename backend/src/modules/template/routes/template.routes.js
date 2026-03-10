const express = require("express");
const templateController = require("../controller/template.controller");
const authMiddleware = require("../../../middleware/authMiddleware");
const { validateBody } = require("../../../middleware/validate");
const { templateCreate, templateUpdate } = require("../../../middleware/validators");

const router = express.Router();

router.get("/", authMiddleware, (req, res) => templateController.getAll(req, res));
router.get("/:id", authMiddleware, (req, res) => templateController.getById(req, res));
router.post(
  "/",
  authMiddleware,
  validateBody(templateCreate),
  (req, res) => templateController.create(req, res)
);
router.put(
  "/:id",
  authMiddleware,
  validateBody(templateUpdate),
  (req, res) => templateController.update(req, res)
);
router.delete("/:id", authMiddleware, (req, res) => templateController.delete(req, res));

module.exports = router;
