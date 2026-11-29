import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler } from "./middleware/errorHandler";
import { logger } from "./middleware/logger";
import { notFound } from "./middleware/notFound";
import { requestId } from "./middleware/requestId";
import { healthRoutes } from "./routes/health.routes";

export function createApp(corsOrigin: string) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: "100kb" }));
  app.use(requestId);
  app.use(logger);
  app.use(healthRoutes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
