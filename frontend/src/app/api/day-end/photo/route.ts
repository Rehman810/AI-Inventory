import { NextResponse } from "next/server";
import { checkShelfPhoto } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fileName = String(body.fileName ?? "").trim();
    if (!fileName) {
      return NextResponse.json({ error: "Choose a shelf photo." }, { status: 400 });
    }
    return NextResponse.json(await checkShelfPhoto(fileName));
  } catch (error) {
    return jsonError(error);
  }
}
