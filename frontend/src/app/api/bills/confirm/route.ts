import { NextResponse } from "next/server";
import { confirmBill } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";
import type { BillDraft } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const draft = (await request.json()) as BillDraft;
    if (!draft?.id || !draft.kind) {
      return NextResponse.json({ error: "Bill draft is incomplete." }, { status: 400 });
    }
    return NextResponse.json(await confirmBill(draft));
  } catch (error) {
    return jsonError(error);
  }
}
