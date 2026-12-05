import { NextResponse } from "next/server";
import { lookupBarcode } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = String(body.code ?? "").trim();
    if (!code) {
      return NextResponse.json({ error: "Enter a barcode." }, { status: 400 });
    }
    return NextResponse.json(await lookupBarcode(code));
  } catch (error) {
    return jsonError(error);
  }
}
