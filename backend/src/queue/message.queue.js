const { Queue } = require("bullmq");
const connection = require("../config/redis");

let messageQueue;

if (connection) {
  messageQueue = new Queue("blast-messages", {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: true,
    },
  });

  messageQueue.on("error", (err) => {
    console.error("Queue error:", err);
  });
  messageQueue.isMock = false;
} else {
  console.warn("Redis not available - creating mock queue");
  let hasWarnedNotQueued = false;
  // Create a mock queue that does nothing
  messageQueue = {
    isMock: true,
    add: async () => {
      if (!hasWarnedNotQueued) {
        console.warn("Redis not available - message not queued");
        hasWarnedNotQueued = true;
      }
      return { id: 'mock-' + Date.now() };
    },
    getJobs: async () => [],
    close: async () => {},
    on: () => {}
  };
}

module.exports = messageQueue;
