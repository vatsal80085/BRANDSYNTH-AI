import mongoose from "mongoose";

/**
 * Central MongoDB connection handling.
 *
 * The gateway can run without MongoDB for local UI work and tests (an in-memory
 * repository fallback is used), but when MONGODB_URI is configured we retry in
 * the background so a database that starts after the API still gets picked up.
 */

let connectionPromise: Promise<typeof mongoose> | null = null;
let configuredUri: string | null = null;
let lastAttemptAt = 0;
const RETRY_INTERVAL_MS = 10_000;

export function setDatabaseUri(uri: string | null): void {
  configuredUri = uri;
}

export function isDatabaseConfigured(): boolean {
  return configuredUri !== null;
}

export async function connectToDatabase(uri: string): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    })
    .then((instance) => {
      console.info(
        `MongoDB connected: ${instance.connection.host}/${instance.connection.name}`,
      );
      return instance;
    })
    .catch((error: unknown) => {
      connectionPromise = null;
      throw error;
    });

  return connectionPromise;
}

/**
 * Best-effort connection check used by the repository before every operation.
 * Returns true when MongoDB is usable; returns false (never throws) when the
 * fallback in-memory store should be used instead.
 */
export async function ensureDatabase(): Promise<boolean> {
  if (mongoose.connection.readyState === 1) return true;
  if (!configuredUri) return false;

  if (connectionPromise) {
    try {
      await connectionPromise;
      return true;
    } catch {
      return false;
    }
  }

  const now = Date.now();
  if (now - lastAttemptAt < RETRY_INTERVAL_MS) return false;
  lastAttemptAt = now;

  try {
    await connectToDatabase(configuredUri);
    return true;
  } catch (error) {
    console.warn(
      "MongoDB connection failed; using in-memory store:",
      error instanceof Error ? error.message : error,
    );
    return false;
  }
}

export async function disconnectFromDatabase(): Promise<void> {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus(): "connected" | "disconnected" {
  return mongoose.connection.readyState === 1 ? "connected" : "disconnected";
}
