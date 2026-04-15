import pino from "pino";
import pinoHttp from "pino-http";
import { config } from "./config.js";

export const logger = pino({
  level: config.env === "development" ? "debug" : "info"
});

export const httpLogger = pinoHttp({
  logger
});

