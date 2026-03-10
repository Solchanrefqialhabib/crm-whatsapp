const express = require("express");
const authMiddleware = require("../../../middleware/authMiddleware");
const janjiBayarController = require("../controller/janji-bayar.controller");

const router = express.Router();

router.get("/", authMiddleware, (req, res) => janjiBayarController.getAll(req, res));
router.get("/followup-logs", authMiddleware, (req, res) =>
  janjiBayarController.getFollowupLogs(req, res)
);
router.post("/", authMiddleware, (req, res) => janjiBayarController.create(req, res));
router.put("/:id", authMiddleware, (req, res) => janjiBayarController.update(req, res));
router.delete("/:id", authMiddleware, (req, res) => janjiBayarController.remove(req, res));
router.post("/followup-logs/:id/retry", authMiddleware, (req, res) =>
  janjiBayarController.retryFollowupLog(req, res)
);

module.exports = router;
