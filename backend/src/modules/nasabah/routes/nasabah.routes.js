const express = require("express");
const nasabahController = require("../controller/nasabah.controller");
const authMiddleware = require("../../../middleware/authMiddleware");
const upload = require("../../../utils/upload");
const { validateBody } = require("../../../middleware/validate");
const { nasabahCreate, nasabahUpdate } = require("../../../middleware/validators");

const router = express.Router();

router.get("/", authMiddleware, (req, res) =>
  nasabahController.getAllNasabah(req, res)
);

router.get("/:id", authMiddleware, (req, res) =>
  nasabahController.getNasabahById(req, res)
);

router.post("/", authMiddleware, validateBody(nasabahCreate), (req, res) =>
  nasabahController.createNasabah(req, res)
);

router.put("/:id", authMiddleware, validateBody(nasabahUpdate), (req, res) =>
  nasabahController.updateNasabah(req, res)
);

router.delete("/:id", authMiddleware, (req, res) =>
  nasabahController.deleteNasabah(req, res)
);

router.post(
  "/upload",
  authMiddleware,
  upload.single("file"),
  (req, res) => nasabahController.uploadExcel(req, res)
);

module.exports = router;
