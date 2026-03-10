const express = require("express");
const authMiddleware = require("../../../middleware/authMiddleware");
const roleMiddleware = require("../../../middleware/roleMiddleware");
const monitoringController = require("../controller/monitoring.controller");

const router = express.Router();

router.get("/overview", authMiddleware, roleMiddleware("admin"), (req, res) =>
  monitoringController.getOverview(req, res)
);

router.get("/health", authMiddleware, roleMiddleware("admin"), (req, res) =>
  monitoringController.getHealth(req, res)
);

router.get("/audit-logs", authMiddleware, roleMiddleware("admin"), (req, res) =>
  monitoringController.getAuditLogs(req, res)
);

module.exports = router;
