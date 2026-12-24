import path from "node:path";
import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
export default {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["mongoose"],
  turbopack: { root: path.dirname(fileURLToPath(import.meta.url)) },
};
