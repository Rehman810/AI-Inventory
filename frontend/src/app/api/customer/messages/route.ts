import { NextResponse } from "next/server";
import { fetchCustomerMessages } from "@/lib/api/service";
import { jsonError } from "@/lib/api/http";

export async function GET() {
  try {
    const messages = await fetchCustomerMessages();
    return NextResponse.json({ messages });
  } catch (error) {
    return jsonError(error);
  }
}
