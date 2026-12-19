import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const REMOTE_PASSWORD = (
  process.env.POSADA_TRINEO_PASSWORD ||
  process.env.POSADA_AWARDS_PASSWORD ||
  "Batmanabrira"
).toLowerCase();

function noStoreJson(body: unknown, status = 200) {
  const res = NextResponse.json(body, { status });
  res.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0"
  );
  return res;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const provided = String(body?.password || "").trim().toLowerCase();

    if (!provided || provided !== REMOTE_PASSWORD) {
      return noStoreJson({ error: "Contraseña incorrecta" }, 401);
    }

    return noStoreJson({ ok: true });
  } catch {
    return noStoreJson({ error: "Solicitud inválida" }, 400);
  }
}
