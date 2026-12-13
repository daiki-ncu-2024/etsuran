import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getClearSessionCookieOptions,
} from "@/lib/session";

export const runtime = "nodejs";

export async function POST() {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(SESSION_COOKIE_NAME, "", getClearSessionCookieOptions());
  return response;
}
