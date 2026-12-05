import { NextResponse } from "next/server";
import { registerUser } from "@/lib/api/service";
import { applyAuthCookies } from "@/lib/api/session";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");
    const shopName = String(body.shopName ?? "").trim();
    if (!name || !email || !password || !shopName) {
      return NextResponse.json(
        { error: "Fill in name, shop, email, and password." },
        { status: 400 },
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Use at least 8 characters for the password." },
        { status: 400 },
      );
    }
    const payload = await registerUser({ name, email, password, shopName });
    const response = NextResponse.json({ user: payload.user });
    applyAuthCookies(response, payload.tokens);
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
