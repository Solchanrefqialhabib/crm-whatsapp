const express = require("express");
const authMiddleware = require("../../../middleware/authMiddleware");
const { validateBody } = require("../../../middleware/validate");
const { dncCreate } = require("../../../middleware/validators");
const dncController = require("../controller/dnc.controller");

const router = express.Router();

router.get("/", authMiddleware, (req, res) => dncController.getAll(req, res));
router.post(
  "/",
  authMiddleware,
  validateBody(dncCreate),
  (req, res) => dncController.create(req, res)
);
router.delete("/:id", authMiddleware, (req, res) =>
  dncController.remove(req, res)
);

module.exports = router;

