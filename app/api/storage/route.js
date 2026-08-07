import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

// Shared key-value storage via Upstash Redis (Vercel Storage).
// Supports both UPSTASH_* and KV_* env names that Vercel may inject.
// Falls back to an in-memory map when Redis isn't configured (local dev).
// GET  /api/storage?key=roster        -> { key, value }
// POST /api/storage  { key, value }   -> { ok: true }

const redisUrl =
  process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const redisToken =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

const redis =
  redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;
const memory = globalThis.__qcTrackerMemory ?? new Map();
if (!globalThis.__qcTrackerMemory) globalThis.__qcTrackerMemory = memory;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "key is required" }, { status: 400 });
  }
  try {
    const value = redis ? await redis.get(key) : (memory.get(key) ?? null);
    return NextResponse.json({ key, value: value ?? null });
  } catch (err) {
    return NextResponse.json({ error: "storage read failed" }, { status: 500 });
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const { key, value } = body || {};
  if (!key) {
    return NextResponse.json({ error: "key is required" }, { status: 400 });
  }
  try {
    if (redis) {
      await redis.set(key, value);
    } else {
      memory.set(key, value);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: "storage write failed" }, { status: 500 });
  }
}
