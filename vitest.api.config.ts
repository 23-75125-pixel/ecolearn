import fs from "node:fs";
import { defineConfig } from "vitest/config";

/**
 * Backend API / RLS test configuration.
 *
 * These tests call the real Supabase API (PostgREST + RPC) as anon, student,
 * tutor and admin users, so they need a running test project. Values are read
 * from, in increasing priority: `.env`, `.env.local`, then the E2E file
 * (`.env.e2e.local`, or the file named by `E2E_ENV_FILE`). Variables that are
 * already set in the real process environment always win, and no value is ever
 * printed.
 */
function readEnvFile(file: string): Record<string, string> {
  if (!fs.existsSync(file)) return {};
  const values: Record<string, string> = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^(?:export\s+)?([A-Z][A-Z0-9_]*)=(.*)$/);
    if (!match) continue;
    const raw = match[2].trim();
    const quoted = raw.length >= 2 && ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'")));
    values[match[1]] = quoted ? raw.slice(1, -1) : raw;
  }
  return values;
}

const fromFiles = {
  ...readEnvFile(".env"),
  ...readEnvFile(".env.local"),
  ...readEnvFile(process.env.E2E_ENV_FILE ?? ".env.e2e.local"),
};

const env: Record<string, string> = {};
for (const [key, value] of Object.entries(fromFiles)) {
  if (process.env[key] === undefined) env[key] = value;
}

export default defineConfig({
  test: {
    include: ["api-tests/**/*.spec.ts"],
    environment: "node",
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env,
  },
});
