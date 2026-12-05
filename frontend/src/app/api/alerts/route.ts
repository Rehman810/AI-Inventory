import { NextResponse } from "next/server";
import { fetchAlerts } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function GET() {
  try {
    const payload = await fetchAlerts();
    return NextResponse.json(payload);
  } catch (error) {
    return jsonError(error);
  }
}
