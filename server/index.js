import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { createAnthropicProvider } from "./anthropic.js";
import { liveConfigured, readConfig } from "./config.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// A local .env file is read in development only. In production, use the host's environment settings.
if (process.env.NODE_ENV !== "production") { try { process.loadEnvFile(path.join(root, ".env")); } catch { /* no .env file: fine */ } }

const config = readConfig();
const provider = liveConfigured(config) ? createAnthropicProvider(config) : null;
createApp({ config, provider, distDir: path.join(root, "dist") }).listen(config.port, () =>
  console.log(`PageRelay server on port ${config.port}. Live AI: ${liveConfigured(config) ? "configured" : "NOT configured (mock sample only)"}.`));
