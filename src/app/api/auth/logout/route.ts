import { NextRequest } from "next/server";
import { checkCsrf, jsonOk } from "@/lib/api-helpers";
import { destroyCurrentSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;
  await destroyCurrentSession();
  return jsonOk({ ok: true });
}
