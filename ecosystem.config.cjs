/**
 * PM2 config for printoutly.com. The port is PORT in .env.local, picked by scripts/server/setup.sh.
 *
 *   pm2 logs printoutly-app        # live logs
 */
const fs = require("node:fs");
const path = require("node:path");
const { parseEnv } = require("node:util");

const { PORT } = parseEnv(fs.readFileSync(path.join(__dirname, ".env.local"), "utf8"));
if (!PORT) throw new Error("PORT is missing in .env.local. Run scripts/server/setup.sh.");

module.exports = {
  apps: [
    {
      name: "printoutly-app",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      // Only nginx on this server can reach the app.
      args: `start -H 127.0.0.1 -p ${PORT}`,
      node_args: "--max-old-space-size=1024",
      // One process only: wallet balances and rate limits are kept in its memory (lib/payments, lib/rateLimit.js).
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      max_memory_restart: "1400M",
      exp_backoff_restart_delay: 200,
      kill_timeout: 8000,
      merge_logs: true,
      time: true,
      env: { NODE_ENV: "production" },
    },
  ],
};
