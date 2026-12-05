import { NextResponse } from "next/server";
import { logoutUser } from "@/lib/api/service";
import { clearAuthCookies, readAccessTokenFromRequest } from "@/lib/api/session";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    await logoutUser(readAccessTokenFromRequest(request));
    const response = NextResponse.json({ ok: true });
    clearAuthCookies(response);
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
