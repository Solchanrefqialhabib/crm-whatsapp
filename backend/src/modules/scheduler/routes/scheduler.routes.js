const express = require("express");
const authMiddleware = require("../../../middleware/authMiddleware");
const { validateBody } = require("../../../middleware/validate");
const { schedulerCreate } = require("../../../middleware/validators");
const schedulerController = require("../controller/scheduler.controller");

const router = express.Router();

router.get("/", authMiddleware, (req, res) => schedulerController.getAll(req, res));
router.post(
  "/",
  authMiddleware,
  validateBody(schedulerCreate),
  (req, res) => schedulerController.create(req, res)
);
router.post("/:id/cancel", authMiddleware, (req, res) =>
  schedulerController.cancel(req, res)
);

module.exports = router;

