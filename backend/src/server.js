import { createServer } from "node:http";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db.js";
import { logger } from "./logger.js";

const app = createApp();
const server = createServer(app);

server.listen(config.port, () => {
  logger.info({ port: config.port }, "server started");
});

async function shutdown(signal) {
  logger.info({ signal }, "shutdown requested");
  server.close(async () => {
    await pool.end();
    logger.info("server stopped");
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
