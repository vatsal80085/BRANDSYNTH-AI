import "dotenv/config";

import { createApp } from "./app";
import {
  connectToDatabase,
  setDatabaseUri,
} from "./config/database";
import { validateConfig } from "./config/env";

const config = validateConfig();
const app = createApp(config);

async function start(): Promise<void> {
  if (config.MONGODB_URI) {
    setDatabaseUri(config.MONGODB_URI);
    try {
      await connectToDatabase(config.MONGODB_URI);
    } catch (error) {
      // Keep the gateway usable; the repository falls back to memory and
      // /health reports the database as disconnected.
      console.error("MongoDB connection failed:", error);
    }
  } else {
    console.warn("MONGODB_URI is not set; running without persistence.");
  }

  app.listen(config.PORT, () => {
    console.log(`Express gateway listening on port ${config.PORT}`);
  });
}

void start();
