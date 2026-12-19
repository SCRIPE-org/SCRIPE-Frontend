/**
 * Environment Configuration
 *
 * Validates and exports environment variables with type safety.
 * Uses Zod for runtime validation at app startup.
 */

import { z } from "zod";
import { appLogger } from "../common/logger";

/**
 * Environment schema definition
 */
const envSchema = z.object({
  // API Configuration
  VITE_API_URL: z.string().url().default("http://localhost:5035/api"),

  // App & Central Auth Configuration
  VITE_APP_URL: z.string().url().default("http://localhost:3000"),
  VITE_AUTH_URL: z.string().url().optional(),
  VITE_APP_NAME: z.string().default("SCRIPE"),

  // Feature Flags
  VITE_ENABLE_ANALYTICS: z
    .string()
    .optional()
    .default("false")
    .transform((v) => v === "true"),
  VITE_ENABLE_DEVTOOLS: z
    .string()
    .optional()
    .default(process.env.NODE_ENV === "development" ? "true" : "false")
    .transform((v) => v === "true"),

  // Optional: External Services
  VITE_SENTRY_DSN: z.string().optional(),
});

/**
 * Validate environment variables
 */
function validateEnv() {
  // In development, we access process.env directly
  // In production, Vite inlines these at build time
  const env = {
    VITE_API_URL: process.env.VITE_API_URL,
    VITE_APP_URL: process.env.VITE_APP_URL,
    VITE_AUTH_URL: process.env.VITE_AUTH_URL,
    VITE_APP_NAME: process.env.VITE_APP_NAME,
    VITE_ENABLE_ANALYTICS: process.env.VITE_ENABLE_ANALYTICS,
    VITE_ENABLE_DEVTOOLS: process.env.VITE_ENABLE_DEVTOOLS,
    VITE_SENTRY_DSN: process.env.VITE_SENTRY_DSN,
  };

  const result = envSchema.safeParse(env);

  if (!result.success) {
    const invalidFields = Object.keys(result.error.flatten().fieldErrors).join(", ");
    appLogger.error(`Invalid environment variable keys: ${invalidFields || "unknown"}`);
    // In development, throw to catch issues early
    if (process.env.NODE_ENV === "development") {
      throw new Error("Invalid environment configuration");
    }
  }

  return result.success ? result.data : envSchema.parse({});
}

/**
 * Validated environment configuration
 */
export const env = validateEnv();

/**
 * Type for the validated environment
 */
export type Env = z.infer<typeof envSchema>;
