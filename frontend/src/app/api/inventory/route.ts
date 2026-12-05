import { NextResponse } from "next/server";
import { fetchInventory } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function GET() {
  try {
    const inventory = await fetchInventory();
    return NextResponse.json({ inventory });
  } catch (error) {
    return jsonError(error);
  }
}
