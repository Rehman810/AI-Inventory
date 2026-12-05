import { NextResponse } from "next/server";
import { fetchDayEnd, setDayEndMark } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";
import type { DayEndStatus } from "@/lib/types";

export async function GET() {
  try {
    const marks = await fetchDayEnd();
    return NextResponse.json({ marks });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const itemId = String(body.itemId ?? "");
    const status = body.status as DayEndStatus;
    if (!itemId || !["ok", "low", "empty"].includes(status)) {
      return NextResponse.json({ error: "Pick ok, low, or empty." }, { status: 400 });
    }
    const marks = await setDayEndMark(itemId, status);
    return NextResponse.json({ marks });
  } catch (error) {
    return jsonError(error);
  }
}
