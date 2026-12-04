import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535),
  NODE_ENV: z.enum(["development", "test", "production"]),
  LOG_LEVEL: z.enum(["error", "warn", "info", "debug"]),
  CORS_ORIGIN: z
    .string()
    .trim()
    .min(1)
    .refine(
      (value) =>
        value.split(",").every((part) => {
          try {
            new URL(part.trim());
            return true;
          } catch {
            return false;
          }
        }),
      "must be a comma-separated list of valid URLs",
    ),
  AI_SERVICE_URL: z.url(),
  AI_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive(),
  AI_ENGINE_API_KEY: z.string().min(1).optional(),
  MONGODB_URI: z
    .string()
    .regex(
      /^mongodb(\+srv)?:\/\//,
      "must start with mongodb:// or mongodb+srv://",
    )
    .optional(),
});

export type Env = z.infer<typeof envSchema>;

export class ConfigError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment configuration:\n${issues.join("\n")}`);
    this.name = "ConfigError";
  }
}

export function validateConfig(
  source: NodeJS.ProcessEnv = process.env,
): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".")}: ${issue.message}`,
    );
    throw new ConfigError(issues);
  }

  return result.data;
}
