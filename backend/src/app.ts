import cors from "cors";
import express from "express";
import helmet from "helmet";
import type { Env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { logger } from "./middleware/logger";
import { notFound } from "./middleware/notFound";
import { requestId } from "./middleware/requestId";
import { createApiRouter } from "./routes/api.routes";
import { createHealthRoutes } from "./routes/health.routes";

const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/;

export function createApp(config: Env) {
  const app = express();
  const configuredOrigins = config.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Non-browser clients (curl, health checks) send no Origin header.
        if (!origin) return callback(null, true);
        if (configuredOrigins.includes(origin)) return callback(null, true);
        // Vite may fall back to 5174/5175 when 5173 is occupied; allow any
        // loopback port during local development so the UI still works.
        if (config.NODE_ENV === "development" && LOCAL_ORIGIN.test(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(requestId);
  app.use(logger);
  app.use(createHealthRoutes(config));
  app.use("/api/v1", createApiRouter(config));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
