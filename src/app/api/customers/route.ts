import { NextRequest, NextResponse } from "next/server";
import { getDb, type CustomerRow } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  getClearSessionCookieOptions,
  getSessionCookieOptions,
  refreshSessionToken,
  verifySessionToken,
} from "@/lib/session";

export const runtime = "nodejs";

const PAGE_SIZE = 20;

const MSG_UNAUTHENTICATED = "ログインしてください";
const MSG_TIMEOUT = "セッションが切れました。再ログインしてください";
const MSG_SYSTEM_ERROR =
  "システムエラーが発生しました。時間をおいて再度お試しください";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
} as const;

type AdminCustomerDto = {
  customer_id: string;
  name: string;
  address: string;
  favorite_food: string;
};

type StaffCustomerDto = {
  customer_id: string;
  name: string;
  favorite_food: string;
};

function withNoCache(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", NO_CACHE_HEADERS["Cache-Control"]);
  response.headers.set("Pragma", NO_CACHE_HEADERS.Pragma);
  return response;
}

function parsePageParam(rawPage: string | null): number {
  if (!rawPage || !/^\d+$/.test(rawPage)) {
    return 1;
  }
  const parsed = Number(rawPage);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
}

function normalizeNullableText(value: string | null): string {
  return value === null || value === "" ? "-" : value;
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const verification = await verifySessionToken(token);

    if (!verification.valid) {
      const message =
        verification.reason === "timeout" ? MSG_TIMEOUT : MSG_UNAUTHENTICATED;
      const response = withNoCache(
        NextResponse.json({ message }, { status: 401 }),
      );
      response.cookies.set(
        SESSION_COOKIE_NAME,
        "",
        getClearSessionCookieOptions(),
      );
      return response;
    }

    const { payload } = verification;
    const db = getDb();

    const countRow = db
      .prepare("SELECT COUNT(*) AS total_count FROM customers")
      .get() as { total_count: number };
    const totalCount = countRow.total_count;
    const totalPages = Math.ceil(totalCount / PAGE_SIZE);

    let page = parsePageParam(request.nextUrl.searchParams.get("page"));
    if (totalCount > 0 && page > totalPages) {
      page = 1;
    }

    const offset = (page - 1) * PAGE_SIZE;
    const rows = db
      .prepare(
        `SELECT customer_id, name, address, favorite_food
         FROM customers
         ORDER BY customer_id ASC
         LIMIT ? OFFSET ?`,
      )
      .all(PAGE_SIZE, offset) as CustomerRow[];

    const customers: Array<AdminCustomerDto | StaffCustomerDto> =
      payload.role === "admin"
        ? rows.map((row) => ({
            customer_id: row.customer_id,
            name: row.name,
            address: normalizeNullableText(row.address),
            favorite_food: normalizeNullableText(row.favorite_food),
          }))
        : rows.map((row) => ({
            customer_id: row.customer_id,
            name: row.name,
            favorite_food: normalizeNullableText(row.favorite_food),
          }));

    const refreshedToken = await refreshSessionToken(payload);
    const response = withNoCache(
      NextResponse.json(
        {
          role: payload.role,
          current_page: page,
          total_pages: totalPages,
          customers,
        },
        { status: 200 },
      ),
    );
    response.cookies.set(
      SESSION_COOKIE_NAME,
      refreshedToken,
      getSessionCookieOptions(),
    );
    return response;
  } catch (error) {
    console.error("Customers API error:", error);
    return withNoCache(
      NextResponse.json({ message: MSG_SYSTEM_ERROR }, { status: 500 }),
    );
  }
}
