import { NextRequest, NextResponse } from "next/server";
import { TRINEO_CARDS } from "@/lib/trineo-cards";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const TRINEO_PASSWORD = (
  process.env.POSADA_TRINEO_PASSWORD || "Batmanabrira"
).toLowerCase();

function noStoreJson(body: unknown, status = 200) {
  const res = NextResponse.json(body, { status });
  res.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0"
  );
  return res;
}

export async function GET(req: NextRequest) {
  const provided = (
    req.headers.get("x-trineo-password") ||
    req.nextUrl.searchParams.get("password") ||
    ""
  )
    .trim()
    .toLowerCase();

  if (!provided || provided !== TRINEO_PASSWORD) {
    return noStoreJson({ error: "Contraseña incorrecta" }, 401);
  }

  return noStoreJson({
    success: true,
    total: TRINEO_CARDS.length,
    cards: TRINEO_CARDS,
  });
}
