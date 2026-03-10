const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const env = require("./config/env");
const whatsappService = require("./services/whatsapp.service");
const messageWorker = require("./queue/workers/message.worker");
const authService = require("./modules/auth/service/auth.service");
const schedulerEngine = require("./services/scheduler.engine");
const janjiFollowupEngine = require("./services/janjiFollowup.engine");

whatsappService.initAll();

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: env.frontendUrl,
    methods: ["GET", "POST"],
  },
});

global.io = io;

io.on("connection", (socket) => {
  console.log("Socket client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Socket client disconnected:", socket.id);
  });

  socket.on("request_qr", () => {
    const isQRReady = whatsappService.isQRReady();
    const isReady = whatsappService.isReady();
    const qrPayload = whatsappService.getFirstQr();
    socket.emit("whatsapp_status", {
      qrReady: isQRReady,
      ready: isReady,
      qr: qrPayload?.qr || null,
      deviceId: qrPayload?.deviceId || null,
    });
  });

  socket.on("get_blast_status", () => {
    socket.emit("blast_status", {
      status: "monitoring",
    });
  });
});

(async () => {
  try {
    await authService.ensureAdmin();
  } catch (error) {
    console.error("Error creating default admin:", error.message);
  }

  schedulerEngine.start();
  janjiFollowupEngine.start();

  server.listen(env.port, () => {
    console.log(`\nServer running on port ${env.port}`);
    console.log(`Frontend URL: ${env.frontendUrl}`);
    console.log("WhatsApp service initialized");
    console.log(
      messageWorker
        ? "Message Queue Worker started\n"
        : "Message Queue Worker disabled (Redis not available)\n"
    );
  });
})();

process.on("SIGINT", async () => {
  console.log("\nShutting down gracefully...");
  try {
    schedulerEngine.stop();
    janjiFollowupEngine.stop();
    await io.close();
    server.close(() => {
      console.log("Server closed");
      process.exit(0);
    });
  } catch (error) {
    console.error("Shutdown error:", error.message);
    process.exit(1);
  }
});
