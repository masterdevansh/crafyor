import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "./security";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonErr(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function checkCsrf(req: NextRequest): NextResponse | null {
  if (!assertSameOrigin(req)) {
    return jsonErr("Cross-origin request rejected.", 403);
  }
  return null;
}
