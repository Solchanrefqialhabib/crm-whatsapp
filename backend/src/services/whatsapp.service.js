const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const env = require("../config/env");

class WhatsAppService {
  constructor() {
    this.clients = new Map();
    this.deviceStatuses = new Map();
    this.deviceOrder = this.parseDeviceOrder();
    this.lastIndex = 0;
    this.reconnectTimers = new Map();
  }

  parseDeviceOrder() {
    const fromEnv = process.env.WA_DEVICES;
    if (fromEnv && fromEnv.trim()) {
      return fromEnv
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
    return ["device1", "device2", "device3"];
  }

  emitStatusUpdate(deviceId) {
    if (!global.io) return;

    const payload = this.getStatus(deviceId);
    global.io.emit("whatsapp_device_status", payload);
  }

  sanitizeStatus(status) {
    if (!status) return null;

    return {
      deviceId: status.deviceId,
      status: status.status,
      ready: status.ready,
      qr: status.qr,
      phoneNumber: status.phoneNumber || null,
      lastUsed: status.lastUsed || null,
      lastError: status.lastError || null,
      updatedAt: status.updatedAt,
    };
  }

  setStatus(deviceId, partial) {
    const current = this.deviceStatuses.get(deviceId) || {
      deviceId,
      status: "unknown",
      qr: null,
      ready: false,
      phoneNumber: null,
      lastUsed: null,
      lastError: null,
      updatedAt: new Date().toISOString(),
    };

    this.deviceStatuses.set(deviceId, {
      ...current,
      ...partial,
      updatedAt: new Date().toISOString(),
    });
    this.emitStatusUpdate(deviceId);
  }

  clearReconnectTimer(deviceId) {
    const timer = this.reconnectTimers.get(deviceId);
    if (timer) {
      clearTimeout(timer);
      this.reconnectTimers.delete(deviceId);
    }
  }

  scheduleReconnect(deviceId, delayMs = 5000) {
    this.clearReconnectTimer(deviceId);
    const timer = setTimeout(() => {
      this.reconnectTimers.delete(deviceId);
      this.restartClient(deviceId).catch((error) => {
        console.error(`${deviceId} reconnect error:`, error.message);
      });
    }, delayMs);
    this.reconnectTimers.set(deviceId, timer);
  }

  initAll() {
    this.deviceOrder.forEach((deviceId) => {
      this.initClient(deviceId);
    });
  }

  initClient(deviceId) {
    if (!this.deviceOrder.includes(deviceId)) {
      this.deviceOrder.push(deviceId);
    }

    const existingClient = this.clients.get(deviceId);
    if (existingClient) {
      return this.getStatus(deviceId);
    }

    const client = new Client({
      authStrategy: new LocalAuth({
        clientId: deviceId,
        dataPath: env.whatsapp.sessionPath,
      }),
      puppeteer: {
        headless: env.whatsapp.headless,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      },
    });

    this.setStatus(deviceId, {
      status: "initializing",
      qr: null,
      ready: false,
      lastError: null,
    });

    client.on("qr", (qr) => {
      console.log(`\n=== QR UNTUK ${deviceId} ===`);
      qrcode.generate(qr, { small: true });

      this.setStatus(deviceId, {
        status: "qr_required",
        qr,
        ready: false,
      });
    });

    client.on("ready", async () => {
      console.log(`${deviceId} ready`);
      this.clearReconnectTimer(deviceId);

      let phoneNumber = null;
      try {
        const info = await client.getState();
        if (info) {
          const me = client.info?.wid?.user;
          phoneNumber = me || null;
        }
      } catch (error) {
        // Ignore metadata fetch errors, connection is still usable.
      }

      this.setStatus(deviceId, {
        status: "ready",
        qr: null,
        ready: true,
        phoneNumber,
      });
    });

    client.on("authenticated", () => {
      console.log(`${deviceId} authenticated`);
      this.clearReconnectTimer(deviceId);

      this.setStatus(deviceId, {
        status: "authenticated",
        lastError: null,
      });
    });

    client.on("auth_failure", (msg) => {
      console.error(`${deviceId} auth failure:`, msg);

      this.setStatus(deviceId, {
        status: "auth_failure",
        ready: false,
        lastError: msg || "auth_failure",
      });
      this.scheduleReconnect(deviceId, 5000);
    });

    client.on("disconnected", (reason) => {
      console.log(`${deviceId} disconnected:`, reason);

      this.setStatus(deviceId, {
        status: "disconnected",
        ready: false,
        qr: null,
        lastError: reason || "disconnected",
      });
      this.scheduleReconnect(deviceId, 5000);
    });

    client.on("change_state", (state) => {
      this.setStatus(deviceId, {
        status: String(state || "unknown").toLowerCase(),
      });
    });

    client.initialize().catch((error) => {
      console.error(`${deviceId} initialize error:`, error.message);
      this.setStatus(deviceId, {
        status: "init_error",
        ready: false,
        lastError: error.message,
      });
      this.scheduleReconnect(deviceId, 5000);
    });

    this.clients.set(deviceId, client);
    return this.getStatus(deviceId);
  }

  getAllStatuses() {
    return this.deviceOrder.map((deviceId) => this.getStatus(deviceId));
  }

  getStatus(deviceId) {
    return this.sanitizeStatus(this.deviceStatuses.get(deviceId));
  }

  isReady() {
    return this.getReadyDevices().length > 0;
  }

  isQRReady() {
    return this.deviceOrder.some(
      (deviceId) => this.deviceStatuses.get(deviceId)?.status === "qr_required"
    );
  }

  getFirstQr() {
    for (const deviceId of this.deviceOrder) {
      const status = this.deviceStatuses.get(deviceId);
      if (status?.status === "qr_required" && status.qr) {
        return {
          deviceId,
          qr: status.qr,
        };
      }
    }
    return null;
  }

  getReadyDevices() {
    return this.deviceOrder.filter(
      (deviceId) => this.deviceStatuses.get(deviceId)?.ready
    );
  }

  pickNextReadyDevice() {
    const readyDevices = this.getReadyDevices();

    if (!readyDevices.length) {
      throw new Error("Tidak ada device WhatsApp yang ready");
    }

    const deviceId = readyDevices[this.lastIndex % readyDevices.length];
    this.lastIndex += 1;

    return deviceId;
  }

  async ensureRuntimeReady(deviceId) {
    const client = this.clients.get(deviceId);
    if (!client) {
      throw new Error(`Device ${deviceId} tidak ditemukan`);
    }

    try {
      const state = await client.getState();
      if (!state) {
        throw new Error("state_unknown");
      }
    } catch (error) {
      this.setStatus(deviceId, {
        status: "runtime_error",
        ready: false,
        lastError: error.message || "runtime_check_failed",
      });
      this.scheduleReconnect(deviceId, 2000);
      throw new Error(`Device ${deviceId} tidak siap, reconnect otomatis berjalan`);
    }
  }

  async sendMessage(deviceId, number, message) {
    const client = this.clients.get(deviceId);
    const status = this.deviceStatuses.get(deviceId);

    if (!client || !status?.ready) {
      throw new Error(`Device ${deviceId} tidak ready`);
    }

    const formattedNumber = String(number)
      .replace(/\D/g, "")
      .replace(/^0/, "62");
    const chatId = `${formattedNumber}@c.us`;

    if (!formattedNumber || formattedNumber.length < 9) {
      throw new Error("Nomor WhatsApp tidak valid");
    }

    await this.ensureRuntimeReady(deviceId);

    let result;
    try {
      result = await client.sendMessage(chatId, message);
    } catch (error) {
      const rawMessage = String(error?.message || "");
      const isExecutionContextError =
        rawMessage.includes("Execution context was destroyed") ||
        rawMessage.includes("reading 'evaluate'");

      this.setStatus(deviceId, {
        status: "runtime_error",
        ready: false,
        lastError: rawMessage || "send_failed",
      });
      this.scheduleReconnect(deviceId, 2000);

      if (isExecutionContextError) {
        throw new Error(
          `Device ${deviceId} sesi browser tidak stabil, reconnect otomatis berjalan`
        );
      }

      throw error;
    }

    this.setStatus(deviceId, {
      lastUsed: new Date().toISOString(),
      ready: true,
      lastError: null,
    });

    return result;
  }

  async sendMessageAuto(number, message) {
    const attempted = new Set();
    let lastError = null;

    while (attempted.size < this.deviceOrder.length) {
      let deviceId = null;

      try {
        deviceId = this.pickNextReadyDevice();
      } catch (error) {
        lastError = error;
        break;
      }

      if (!deviceId || attempted.has(deviceId)) {
        break;
      }

      attempted.add(deviceId);

      try {
        const result = await this.sendMessage(deviceId, number, message);
        return {
          deviceId,
          result,
        };
      } catch (error) {
        lastError = error;
      }
    }

    throw new Error(lastError?.message || "Tidak ada device WhatsApp yang siap");
  }

  async disconnectClient(deviceId) {
    this.clearReconnectTimer(deviceId);
    const client = this.clients.get(deviceId);
    if (!client) {
      throw new Error(`Device ${deviceId} tidak ditemukan`);
    }

    await client.destroy();
    this.clients.delete(deviceId);
    this.setStatus(deviceId, {
      status: "stopped",
      ready: false,
      qr: null,
    });
    return this.getStatus(deviceId);
  }

  async restartClient(deviceId) {
    this.clearReconnectTimer(deviceId);
    const existing = this.clients.get(deviceId);
    if (existing) {
      await existing.destroy();
      this.clients.delete(deviceId);
    }
    this.setStatus(deviceId, {
      status: "restarting",
      ready: false,
      qr: null,
    });
    return this.initClient(deviceId);
  }
}

module.exports = new WhatsAppService();
