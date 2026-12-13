import { NextResponse } from "next/server";
import { getDb, type AccountRow } from "@/lib/db";
import { hashPassword } from "@/lib/hash";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
  type SessionRole,
} from "@/lib/session";

export const runtime = "nodejs";

const MSG_REQUIRED = "ユーザIDとパスワードを入力してください";
const MSG_MAX_LENGTH = "入力文字数が上限を超えています";
const MSG_INVALID_CREDENTIALS = "ユーザIDまたはパスワードが正しくありません";
const MSG_FORBIDDEN = "閲覧権限がありません。管理者に問い合わせてください";
const MSG_SYSTEM_ERROR =
  "システムエラーが発生しました。時間をおいて再度お試しください";

const MAX_USER_ID_LENGTH = 50;
const MAX_PASSWORD_LENGTH = 100;

function isSessionRole(role: string): role is SessionRole {
  return role === "admin" || role === "staff";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: MSG_REQUIRED }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ message: MSG_REQUIRED }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  if (typeof record.user_id !== "string" || typeof record.password !== "string") {
    return NextResponse.json({ message: MSG_REQUIRED }, { status: 400 });
  }

  const userId = record.user_id.trim();
  const password = record.password;

  if (userId.length === 0 || password.length === 0) {
    return NextResponse.json({ message: MSG_REQUIRED }, { status: 400 });
  }

  if (
    userId.length > MAX_USER_ID_LENGTH ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    return NextResponse.json({ message: MSG_MAX_LENGTH }, { status: 400 });
  }

  try {
    const hashedPassword = hashPassword(password);
    const db = getDb();
    const account = db
      .prepare("SELECT user_id, password, role FROM accounts WHERE user_id = ?")
      .get(userId) as AccountRow | undefined;

    if (!account || account.password !== hashedPassword) {
      return NextResponse.json(
        { message: MSG_INVALID_CREDENTIALS },
        { status: 401 },
      );
    }

    if (!isSessionRole(account.role)) {
      return NextResponse.json({ message: MSG_FORBIDDEN }, { status: 403 });
    }

    const token = await createSessionToken(account.user_id, account.role);
    const response = NextResponse.json(
      { user_id: account.user_id, role: account.role },
      { status: 200 },
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("Login API error:", error);
    return NextResponse.json({ message: MSG_SYSTEM_ERROR }, { status: 500 });
  }
}
