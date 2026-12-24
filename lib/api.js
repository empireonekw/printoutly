import { NextResponse } from "next/server.js";
import mongoose from "mongoose";
import { isDbOffline } from "./db.js";

export class ApiError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

/** Wraps a route handler: maps known errors to clean JSON, hides the rest. */
export function route(handler) {
  return async (req, ctx) => {
    try {
      const params = ctx?.params ? await ctx.params : {};
      const result = await handler(req, params);
      return result instanceof Response ? result : NextResponse.json(result ?? { ok: true });
    } catch (err) {
      if (err.status && err.status < 500) {
        return NextResponse.json({ error: err.message, ...err.extra }, { status: err.status });
      }
      if (err instanceof mongoose.Error.ValidationError) {
        return NextResponse.json({ error: Object.values(err.errors)[0].message }, { status: 400 });
      }
      if (isDbOffline(err)) {
        console.error(`[api] database offline: ${err.message}`);
        return NextResponse.json({ error: "We cannot reach the database right now. Try again in a moment." }, { status: 503 });
      }
      console.error(`[api] ${req.method} ${new URL(req.url).pathname}`, err);
      return NextResponse.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
    }
  };
}

export async function readJson(req) {
  try {
    const body = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {}
  throw new ApiError(400, "Request body must be a JSON object.");
}

export function str(value, label, { min = 1, max = 200, optional = false } = {}) {
  if (optional && (value === undefined || value === null || value === "")) return "";
  if (typeof value !== "string") throw new ApiError(400, `${label} is required.`);
  const v = value.trim();
  if (v.length < min) throw new ApiError(400, min > 1 ? `${label} must be at least ${min} characters.` : `${label} is required.`);
  if (v.length > max) throw new ApiError(400, `${label} must be under ${max} characters.`);
  return v;
}

export function int(value, label, { min = 0, max = 1e8 } = {}) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new ApiError(400, `${label} is out of range.`);
  }
  return value;
}

export function objectId(value, label = "Item") {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value)) throw new ApiError(404, `${label} not found.`);
  return value;
}

/** Mongoose docs to plain JSON for client components. */
export const plain = (doc) => JSON.parse(JSON.stringify(doc));
