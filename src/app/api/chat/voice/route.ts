import { NextResponse } from "next/server";
import { sendChatVoice } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const audio = form.get("audio");
    const mimeType = String(form.get("mimeType") ?? "audio/webm");
    const transcript = String(form.get("transcript") ?? "");
    if (!(audio instanceof Blob)) {
      return NextResponse.json({ error: "Missing audio clip." }, { status: 400 });
    }
    const turn = await sendChatVoice(audio, mimeType, undefined, transcript);
    return NextResponse.json(turn);
  } catch (error) {
    return jsonError(error);
  }
}
