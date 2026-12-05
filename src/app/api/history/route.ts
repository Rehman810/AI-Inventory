import { NextResponse } from "next/server";
import { fetchHistory } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function GET() {
  try {
    const history = await fetchHistory();
    return NextResponse.json({ history });
  } catch (error) {
    return jsonError(error);
  }
}
