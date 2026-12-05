import { NextResponse } from "next/server";
import { customerAsk } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = String(body.text ?? "").trim();
    if (!text) {
      return NextResponse.json({ error: "Ask about an item first." }, { status: 400 });
    }
    return NextResponse.json(await customerAsk(text));
  } catch (error) {
    return jsonError(error);
  }
}
