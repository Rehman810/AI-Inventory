import { NextResponse } from "next/server";
import { extractBill } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";
import type { BillKind } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const kind = body.kind as BillKind;
    if (kind !== "MAAL_AAYA" && kind !== "MAAL_BIKA") {
      return NextResponse.json({ error: "Pick Maal Aaya or Maal Bika." }, { status: 400 });
    }
    const fileName = String(body.fileName ?? "bill.jpg");
    const size = Number(body.size ?? 0);
    const draft = await extractBill(kind, fileName, size);
    return NextResponse.json(draft);
  } catch (error) {
    return jsonError(error);
  }
}
