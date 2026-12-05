import { getApiBaseUrl } from "./config";
import type { ApiErrorBody } from "../types";

export class ApiError extends Error {
  status: number;
  body?: ApiErrorBody;

  constructor(message: string, status: number, body?: ApiErrorBody) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function backendFetch(path: string, init: RequestInit = {}) {
  const base = getApiBaseUrl();
  if (!base) {
    throw new ApiError("API_BASE_URL is not set.", 503);
  }

  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${base}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload && "error" in payload
        ? String(payload.error)
        : response.statusText;
    throw new ApiError(message || "Request failed", response.status, payload);
  }

  return payload;
}
