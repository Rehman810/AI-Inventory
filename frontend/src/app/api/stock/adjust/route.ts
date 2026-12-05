import { NextResponse } from "next/server";
import { adjustStock } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const itemId = String(body.itemId ?? "");
    const delta = Number(body.delta);
    if (!itemId || !Number.isFinite(delta) || delta === 0) {
      return NextResponse.json({ error: "Need an item and a plus or minus." }, { status: 400 });
    }
    return NextResponse.json(await adjustStock(itemId, delta));
  } catch (error) {
    return jsonError(error);
  }
}
