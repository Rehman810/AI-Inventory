import { NextResponse } from "next/server";
import { currentUser } from "@/lib/api/service";
import { readAccessTokenFromRequest } from "@/lib/api/session";
import { jsonError } from "@/lib/api/http";

export async function GET(request: Request) {
  try {
    const user = await currentUser(readAccessTokenFromRequest(request));
    return NextResponse.json({ user });
  } catch (error) {
    return jsonError(error);
  }
}
