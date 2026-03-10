const express = require("express");
const rateLimit = require("express-rate-limit");
const authController = require("../controller/auth.controller");
const authMiddleware = require("../../../middleware/authMiddleware");
const roleMiddleware = require("../../../middleware/roleMiddleware");
const { validateBody } = require("../../../middleware/validate");
const {
  authLogin,
  authRegister,
  authUpdateUser,
} = require("../../../middleware/validators");
const env = require("../../../config/env");

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: env.security.authRateLimitWindowMs,
  max: env.security.authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit.",
  },
});

router.post(
  "/login",
  loginLimiter,
  validateBody(authLogin),
  (req, res) => authController.login(req, res)
);
router.post(
  "/register",
  authMiddleware,
  roleMiddleware("admin"),
  validateBody(authRegister),
  (req, res) => authController.register(req, res)
);
router.get("/users", authMiddleware, (req, res) => authController.getAllUsers(req, res));
router.post("/change-password", authMiddleware, (req, res) =>
  authController.changePassword(req, res)
);
router.put(
  "/users/:id",
  authMiddleware,
  roleMiddleware("admin"),
  validateBody(authUpdateUser),
  (req, res) => authController.updateUser(req, res)
);
router.delete(
  "/users/:id",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res) => authController.deleteUser(req, res)
);

module.exports = router;
