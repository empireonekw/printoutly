// npm run deploy: sends your commits to GitHub, then updates the live site over SSH (the first run also sets it up).
// The server login is kept in .deploy-host and your settings in .env.local. Neither goes to GitHub.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
const REPO = "https://github.com/empireonekw/printoutly.git";
const DIR = "/www/wwwroot/printoutly-app";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "");
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const host = read(".deploy-host").trim();
if (!/^[\w.-]+@[\w.:-]+$/.test(host)) stop("Put the server login in a file named .deploy-host, for example: root@203.0.113.5");
if (git("branch", "--show-current") !== "main") stop("Switch to the main branch first: the live site runs main.");
if (git("status", "--porcelain")) stop("Some changes are not committed yet. Commit them first, then run this again.");

console.log("==> Sending commits to GitHub");
if (spawnSync("git", ["push", "origin", "main"], { stdio: "inherit" }).status !== 0) stop("GitHub did not accept the push. Nothing was changed on the server.");

console.log("==> Updating the live site");
// The settings travel through the encrypted connection's input, so they never show up in a command line.
// The server keeps its own database address, web address and encryption key (scripts/server/env.mjs).
const remote = [
  "set -e",
  "export ENV_FROM_PC=$(mktemp)",
  "trap 'rm -f $ENV_FROM_PC' EXIT",
  "cat > $ENV_FROM_PC",
  `[ -d ${DIR}/.git ] || git clone ${REPO} ${DIR}`,
  `bash ${DIR}/scripts/deploy.sh < /dev/null`,
].join("\n");
const { status } = spawnSync("ssh", ["-T", "-o", "ServerAliveInterval=20", host, remote], { input: read(".env.local"), stdio: ["pipe", "inherit", "inherit"] });
process.exit(status ?? 1);
