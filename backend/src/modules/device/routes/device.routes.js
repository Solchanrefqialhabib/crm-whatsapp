const express = require("express");
const deviceController = require("../controller/device.controller");
const authMiddleware = require("../../../middleware/authMiddleware");
const roleMiddleware = require("../../../middleware/roleMiddleware");

const router = express.Router();

router.get("/", authMiddleware, (req, res) =>
  deviceController.getStatuses(req, res)
);
router.get("/qr", authMiddleware, (req, res) =>
  deviceController.getQr(req, res)
);
router.post("/:deviceId/init", authMiddleware, roleMiddleware("admin"), (req, res) =>
  deviceController.initDevice(req, res)
);
router.post(
  "/:deviceId/restart",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res) => deviceController.restartDevice(req, res)
);
router.post(
  "/:deviceId/disconnect",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res) => deviceController.disconnectDevice(req, res)
);

module.exports = router;
