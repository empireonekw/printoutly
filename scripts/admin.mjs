// npm run admin: makes an admin account, or gives an existing one admin access and a new password.
// Asks for the email and password, so neither is ever written to a file. Only the bcrypt hash is saved.
import readline from "node:readline/promises";
import { Writable } from "node:stream";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "../lib/db.js";
import User from "../models/User.js";

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

async function ask(question, hidden) {
  if (hidden) process.stdout.write(question);
  const output = hidden ? new Writable({ write: (_c, _e, done) => done() }) : process.stdout;
  const rl = readline.createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
  const answer = await rl.question(hidden ? "" : question);
  rl.close();
  if (hidden) process.stdout.write("\n");
  return answer;
}

let { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
if (!email || !password) {
  if (!process.stdin.isTTY) stop("Run this in a terminal: it asks for the email and password.");
  email = await ask("Admin email: ");
  password = await ask("Password (not shown while you type): ", true);
  if (password !== (await ask("Same password again: ", true))) stop("The two passwords are different. Nothing was changed.");
}
email = email.trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) stop("That is not a valid email address.");
if (password.length < 10) stop("Use at least 10 characters for an admin password.");
if (Buffer.byteLength(password) > 72) stop("Use a password under 72 characters.");
if (password.includes("\uFFFD")) stop("This terminal garbled a special character in the password. Use one without it, or set the terminal to UTF-8.");

await connectDb();
const before = await User.findOne({ email });
await User.updateOne(
  { email },
  {
    // Older logins stop working, so a changed password takes effect everywhere.
    $set: { role: "admin", passwordHash: await bcrypt.hash(password, 11), sessionsFrom: new Date() },
    $unset: { suspendedAt: 1, suspendReason: 1 },
    $setOnInsert: { name: "Admin", businessName: "Printoutly" },
  },
  { upsert: true }
);
console.log(before ? `${email} is an admin and has the new password.` : `Admin account made: ${email}`);
await mongoose.disconnect();
