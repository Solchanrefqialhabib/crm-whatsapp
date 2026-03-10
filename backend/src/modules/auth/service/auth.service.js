const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../../../config/db");
const env = require("../../../config/env");

class AuthService {
  async login(username, password) {
    const connection = await pool.getConnection();
    try {
      const [users] = await connection.query(
        "SELECT id, username, password, role FROM users WHERE username = ?",
        [username]
      );

      if (users.length === 0) {
        throw new Error("User tidak ditemukan");
      }

      const user = users[0];
      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        throw new Error("Password salah");
      }

      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          role: user.role,
        },
        env.jwt.secret,
        { expiresIn: env.jwt.expiresIn }
      );

      return {
        id: user.id,
        username: user.username,
        role: user.role,
        token,
      };
    } finally {
      connection.release();
    }
  }

  async register(username, password, role = "staff") {
    const connection = await pool.getConnection();
    try {
      const [existing] = await connection.query(
        "SELECT id FROM users WHERE username = ?",
        [username]
      );

      if (existing.length > 0) {
        throw new Error("Username sudah terdaftar");
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const [result] = await connection.query(
        "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
        [username, hashedPassword, role]
      );

      return {
        id: result.insertId,
        username,
        role,
      };
    } finally {
      connection.release();
    }
  }

  async verifyToken(token) {
    try {
      return jwt.verify(token, env.jwt.secret);
    } catch (error) {
      throw new Error("Token tidak valid");
    }
  }

  async getAllUsers() {
    const connection = await pool.getConnection();
    try {
      const [users] = await connection.query(
        "SELECT id, username, role, created_at FROM users ORDER BY id DESC"
      );
      return users;
    } finally {
      connection.release();
    }
  }

  async updateUser(id, data) {
    const connection = await pool.getConnection();
    try {
      const [existingUserRows] = await connection.query(
        "SELECT id FROM users WHERE id = ? LIMIT 1",
        [id]
      );

      if (!existingUserRows.length) {
        throw new Error("User tidak ditemukan");
      }

      const [duplicateRows] = await connection.query(
        "SELECT id FROM users WHERE username = ? AND id <> ? LIMIT 1",
        [data.username, id]
      );

      if (duplicateRows.length) {
        throw new Error("Username sudah dipakai user lain");
      }

      if (data.password && String(data.password).trim()) {
        const hashedPassword = await bcrypt.hash(String(data.password).trim(), 10);
        await connection.query(
          "UPDATE users SET username = ?, role = ?, password = ? WHERE id = ?",
          [data.username, data.role, hashedPassword, id]
        );
      } else {
        await connection.query(
          "UPDATE users SET username = ?, role = ? WHERE id = ?",
          [data.username, data.role, id]
        );
      }

      const [updatedRows] = await connection.query(
        "SELECT id, username, role, created_at FROM users WHERE id = ? LIMIT 1",
        [id]
      );

      return updatedRows[0];
    } finally {
      connection.release();
    }
  }

  async deleteUser(id, actorId) {
    const connection = await pool.getConnection();
    try {
      if (Number(id) === Number(actorId)) {
        throw new Error("Tidak bisa menghapus akun sendiri");
      }

      const [existingUserRows] = await connection.query(
        "SELECT id FROM users WHERE id = ? LIMIT 1",
        [id]
      );

      if (!existingUserRows.length) {
        throw new Error("User tidak ditemukan");
      }

      await connection.query("DELETE FROM users WHERE id = ?", [id]);
      return { message: "User berhasil dihapus" };
    } finally {
      connection.release();
    }
  }

  async changePassword(userId, oldPassword, newPassword) {
    const connection = await pool.getConnection();
    try {
      const [users] = await connection.query(
        "SELECT password FROM users WHERE id = ?",
        [userId]
      );

      if (users.length === 0) {
        throw new Error("User tidak ditemukan");
      }

      const isPasswordValid = await bcrypt.compare(oldPassword, users[0].password);
      if (!isPasswordValid) {
        throw new Error("Password lama tidak sesuai");
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await connection.query("UPDATE users SET password = ? WHERE id = ?", [
        hashedPassword,
        userId,
      ]);

      return { message: "Password berhasil diubah" };
    } finally {
      connection.release();
    }
  }

  async ensureAdmin() {
    const connection = await pool.getConnection();
    try {
      const { username, password } = env.defaultAdmin;
      const [existing] = await connection.query(
        "SELECT id FROM users WHERE username = ? LIMIT 1",
        [username]
      );

      if (existing.length === 0) {
        const hashed = await bcrypt.hash(password, 10);
        await connection.query(
          "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
          [username, hashed, "admin"]
        );
        console.log(`Default admin created: ${username}`);
      }
    } finally {
      connection.release();
    }
  }
}

module.exports = new AuthService();
