// Reads and changes .env.local on the server. Prints setting names only, never values (except "get").
//   node scripts/server/env.mjs get NAME
//   node scripts/server/env.mjs set NAME VALUE
//   node scripts/server/env.mjs merge < settings-from-your-computer
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env.local");
// The server has its own values for these.
const SERVER_ONLY = ["APP_URL", "PORT", "NODE_ENV"];
// Once the server has these, yours are ignored. Another ENCRYPTION_KEY would make saved Etsy logins unreadable.
const FIRST_TIME_ONLY = ["MONGODB_URI", "ENCRYPTION_KEY", "SESSION_SECRET", "DEMO_PASSWORD"];

const text = fs.existsSync(FILE) ? fs.readFileSync(FILE, "utf8").replace(/\r/g, "") : "";
const current = parseEnv(text);
const nameOf = (line) => /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=/.exec(line)?.[1];

function save(changes) {
  const kept = text.split("\n").filter((line) => !(nameOf(line) in changes));
  while (kept.length && !kept.at(-1).trim()) kept.pop();
  const next = `${[...kept, ...Object.values(changes)].join("\n")}\n`;
  fs.writeFileSync(`${FILE}.tmp`, next, { mode: 0o600 });
  fs.renameSync(`${FILE}.tmp`, FILE);
}

const [command, name, value] = process.argv.slice(2);
if (command === "get") {
  process.stdout.write(current[name] ?? "");
} else if (command === "set") {
  save({ [name]: `${name}=${value}` });
} else if (command === "merge") {
  const incoming = fs.readFileSync(0, "utf8").replace(/\r/g, "");
  const values = parseEnv(incoming);
  const changes = {};
  for (const line of incoming.split("\n")) {
    const key = nameOf(line);
    if (!key || !values[key] || values[key] === current[key]) continue;
    if (SERVER_ONLY.includes(key)) continue;
    if (FIRST_TIME_ONLY.includes(key) && current[key]) {
      if (key === "ENCRYPTION_KEY") console.log("Kept the server's own ENCRYPTION_KEY (yours is different).");
      continue;
    }
    changes[key] = line;
  }
  const names = Object.keys(changes);
  if (names.length) save(changes);
  console.log(names.length ? `Settings updated: ${names.join(", ")}` : "Settings are already up to date.");
} else {
  console.error("Use: get NAME | set NAME VALUE | merge");
  process.exit(1);
}
