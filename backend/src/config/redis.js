const { Redis } = require("ioredis");
const env = require("./env");

if (!env.redis.enabled) {
  console.warn("Redis disabled via REDIS_ENABLED=false");
  module.exports = null;
  return;
}

let connection;

try {
  connection = new Redis({
    host: env.redis.host,
    port: env.redis.port,
    maxRetriesPerRequest: null,
    retryDelayOnFailover: 100,
    enableReadyCheck: false,
    lazyConnect: true,
    retryStrategy: () => null,
    reconnectOnError: () => false,
  });

  connection.on("error", (err) => {
    console.warn("Redis connection failed:", err.message);
    console.warn("Running without Redis - message queue will not work");
  });

  connection.on("connect", () => {
    console.log("Redis connected successfully");
  });
} catch (error) {
  console.warn("Redis initialization failed:", error.message);
  console.warn("Running without Redis - message queue will not work");
  connection = null;
}

module.exports = connection;
