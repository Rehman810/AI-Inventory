import { NextResponse } from "next/server";
import { clearChatMessages, fetchMessages, sendChatMessage } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function GET() {
  try {
    const messages = await fetchMessages();
    return NextResponse.json({ messages });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE() {
  try {
    await clearChatMessages();
    return NextResponse.json({ ok: true, messages: [] });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = String(body.text ?? "").trim();
    if (!text) {
      return NextResponse.json({ error: "Type a message first." }, { status: 400 });
    }
    const turn = await sendChatMessage(text);
    return NextResponse.json(turn);
  } catch (error) {
    return jsonError(error);
  }
}
