import { NextResponse } from "next/server";
import { sendChatVoice } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const audio = form.get("audio");
    const mimeType = String(form.get("mimeType") ?? "audio/webm");
    const transcript = String(form.get("transcript") ?? "");
    const clip = audio instanceof Blob ? audio : new Blob();
    if (clip.size === 0 && !transcript.trim()) {
      return NextResponse.json({ error: "Missing voice clip or transcript." }, { status: 400 });
    }
    const turn = await sendChatVoice(clip, mimeType, undefined, transcript);
    return NextResponse.json(turn);
  } catch (error) {
    return jsonError(error);
  }
}
