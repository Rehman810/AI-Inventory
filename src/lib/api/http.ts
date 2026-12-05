import { NextResponse } from "next/server";
import { ApiError } from "./backend";

export function jsonError(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message, code: String(error.status) },
      { status: error.status },
    );
  }
  const status =
    typeof error === "object" && error && "status" in error
      ? Number((error as { status: number }).status)
      : 500;
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return NextResponse.json({ error: message }, { status: Number.isFinite(status) ? status : 500 });
}
