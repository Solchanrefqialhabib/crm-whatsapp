const express = require("express");
const pesanController = require("../controller/pesan.controller");
const authMiddleware = require("../../../middleware/authMiddleware");
const { validateBody } = require("../../../middleware/validate");
const { pesanSendManual, pesanBlast } = require("../../../middleware/validators");

const router = express.Router();

router.get("/logs", authMiddleware, (req, res) =>
  pesanController.getLogs(req, res)
);

router.get("/stats", authMiddleware, (req, res) =>
  pesanController.getStats(req, res)
);

router.post(
  "/send-manual",
  authMiddleware,
  validateBody(pesanSendManual),
  (req, res) => pesanController.sendManual(req, res)
);

router.post(
  "/blast",
  authMiddleware,
  validateBody(pesanBlast),
  (req, res) => pesanController.blast(req, res)
);

router.post("/campaign", authMiddleware, (req, res) =>
  pesanController.createCampaign(req, res)
);

router.post("/logs/:id/retry", authMiddleware, (req, res) =>
  pesanController.retryLog(req, res)
);

module.exports = router;
