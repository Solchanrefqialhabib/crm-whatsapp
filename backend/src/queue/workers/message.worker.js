const { Worker } = require("bullmq");
const connection = require("../../config/redis");
const sleep = require("../../utils/sleep");
const whatsappService = require("../../services/whatsapp.service");
const pesanRepository = require("../../modules/pesan/repository/pesan.repository");

function randomDelay() {
  const min = 20000;
  const max = 45000;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

let processedCount = 0;
let worker = null;

function normalizeDeviceId(deviceId) {
  const asNumber = Number(deviceId);
  return Number.isInteger(asNumber) && asNumber > 0 ? asNumber : null;
}

if (connection) {
  worker = new Worker(
    "blast-messages",
    async (job) => {
      const { logId, nomor, pesan } = job.data;

      try {
        const response = await whatsappService.sendMessageAuto(nomor, pesan);

        await pesanRepository.updateLogStatus(logId, {
          status: "sent",
          device_id: normalizeDeviceId(response.deviceId),
          error_message: null,
        });

        processedCount += 1;

        if (processedCount % 10 === 0) {
          console.log("Break 60 detik setelah 10 pesan...");
          await sleep(60000);
        }

        const delay = randomDelay();
        console.log(`Delay ${delay} ms sebelum job berikutnya`);
        await sleep(delay);

        return {
          success: true,
          deviceId: response.deviceId,
        };
      } catch (error) {
        await pesanRepository.updateLogStatus(logId, {
          status: "failed",
          device_id: null,
          error_message: error.message,
        });

        throw error;
      }
    },
    {
      connection,
      concurrency: 1,
    }
  );

  worker.on("completed", (job) => {
    console.log(`Job ${job.id} selesai`);
  });

  worker.on("failed", (job, err) => {
    console.error(`Job ${job?.id} gagal:`, err.message);
  });

  console.log("Message Queue Worker started");
} else {
  console.warn("Redis not available - Message Queue Worker not started");
}

module.exports = worker;
