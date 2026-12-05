import { NextResponse } from "next/server";
import { loginUser } from "@/lib/api/service";
import { applyAuthCookies } from "@/lib/api/session";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");
    if (!email || !password) {
      return NextResponse.json(
        { error: "Enter your email and password." },
        { status: 400 },
      );
    }
    const payload = await loginUser({ email, password });
    const response = NextResponse.json({ user: payload.user });
    applyAuthCookies(response, payload.tokens);
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
