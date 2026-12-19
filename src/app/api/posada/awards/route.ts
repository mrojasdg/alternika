import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import {
  AWARD_CATEGORIES,
  AWARD_CODE_PREFIX,
  getAwardVoteCode,
  parseAwardVoteCode,
} from "@/components/posada/awardsData";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const AWARDS_ADMIN_PASSWORD = (
  process.env.POSADA_AWARDS_PASSWORD || "batmanabrira"
).toLowerCase();

function isAdminAuthorized(req: NextRequest): boolean {
  const headerPass = req.headers.get("x-awards-password")?.trim();
  const queryPass = req.nextUrl.searchParams.get("password")?.trim();
  const provided = (headerPass || queryPass || "").toLowerCase();
  return provided === AWARDS_ADMIN_PASSWORD;
}

function noStoreJson(body: unknown, status = 200) {
  const res = NextResponse.json(body, { status });
  res.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0"
  );
  return res;
}

/**
 * POST /api/posada/awards
 * Public endpoint: allows anyone with the link to cast a vote (as many times as they want)
 * Body: { categoryId: string, nomineeName: string }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const categoryId = String(body?.categoryId || "").trim();
    const nomineeName = String(body?.nomineeName || "").trim();

    const code = getAwardVoteCode(categoryId, nomineeName);
    if (!code) {
      return noStoreJson(
        { error: "Categoría o participante no válido." },
        400
      );
    }

    // 1. Check if row already exists for this (category, nominee)
    const { data: existing, error: selectErr } = await supabase
      .from("dynamic_qrs")
      .select("id, scan_count")
      .eq("code", code)
      .maybeSingle();

    if (selectErr) {
      console.error("Awards select error:", selectErr);
      return noStoreJson(
        { error: "Error al conectar con la base de datos." },
        500
      );
    }

    if (existing) {
      // Atomic increment via existing PostgreSQL RPC
      const { error: rpcErr } = await supabase.rpc("increment_qr_scan", {
        target_code: code,
      });

      if (rpcErr) {
        // Fallback direct update
        const nextCount = (existing.scan_count || 0) + 1;
        const { error: updErr } = await supabase
          .from("dynamic_qrs")
          .update({
            scan_count: nextCount,
            updated_at: new Date().toISOString(),
          })
          .eq("code", code);

        if (updErr) {
          console.error("Awards update error:", updErr);
          return noStoreJson({ error: "No se pudo registrar el voto." }, 500);
        }
      }
    } else {
      const now = new Date().toISOString();
      const { error: insertErr } = await supabase.from("dynamic_qrs").insert({
        code,
        business_name: nomineeName,
        destination_url: `https://alternika.com.mx/posada/premios#${categoryId}`,
        scan_count: 1,
        is_active: false,
        created_at: now,
        updated_at: now,
      });

      // Handle rare concurrent first-vote race on unique code constraint
      if (insertErr) {
        if (insertErr.code === "23505") {
          await supabase.rpc("increment_qr_scan", { target_code: code });
        } else {
          console.error("Awards insert error:", insertErr);
          return noStoreJson({ error: "No se pudo guardar el voto." }, 500);
        }
      }
    }

    return noStoreJson({
      success: true,
      categoryId,
      nomineeName,
    });
  } catch (err) {
    console.error("Awards POST exception:", err);
    return noStoreJson({ error: "Error inesperado al registrar voto." }, 500);
  }
}

/**
 * GET /api/posada/awards
 * Admin-only (requires password: batmanabrira)
 * Returns live vote totals, top 3 standings, and full ranking per category
 */
export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return noStoreJson({ error: "Contraseña incorrecta" }, 401);
  }

  try {
    const { data, error } = await supabase
      .from("dynamic_qrs")
      .select("code, business_name, scan_count, updated_at")
      .like("code", `${AWARD_CODE_PREFIX}%`);

    if (error) {
      console.error("Awards GET error:", error);
      return noStoreJson(
        { error: "Error al leer los resultados de Supabase." },
        500
      );
    }

    // Group votes by categoryId
    const byCategory: Record<string, { name: string; votes: number }[]> = {};
    for (const cat of AWARD_CATEGORIES) {
      byCategory[cat.id] = [];
    }

    let totalVotes = 0;

    for (const row of data || []) {
      const parsed = parseAwardVoteCode(String(row.code || ""));
      if (!parsed) continue;
      const votes = Number(row.scan_count || 0);
      if (votes <= 0) continue;
      totalVotes += votes;
      byCategory[parsed.categoryId].push({
        name: parsed.nomineeName,
        votes,
      });
    }

    const categories = AWARD_CATEGORIES.map((cat) => {
      const ranking = (byCategory[cat.id] || []).sort(
        (a, b) => b.votes - a.votes || a.name.localeCompare(b.name, "es")
      );
      const categoryTotalVotes = ranking.reduce((sum, r) => sum + r.votes, 0);
      return {
        categoryId: cat.id,
        number: cat.number,
        title: cat.title,
        emoji: cat.emoji,
        totalVotes: categoryTotalVotes,
        top3: ranking.slice(0, 3),
        allVotes: ranking,
      };
    });

    return noStoreJson({
      success: true,
      totalVotes,
      updatedAt: new Date().toISOString(),
      categories,
    });
  } catch (err) {
    console.error("Awards GET exception:", err);
    return noStoreJson({ error: "Error al consultar resultados." }, 500);
  }
}

/**
 * DELETE /api/posada/awards
 * Admin-only (requires password: batmanabrira)
 * Resets all Navidad Pineda Awards 2026 votes back to 0
 */
export async function DELETE(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return noStoreJson({ error: "Contraseña incorrecta" }, 401);
  }

  try {
    const { error } = await supabase
      .from("dynamic_qrs")
      .delete()
      .like("code", `${AWARD_CODE_PREFIX}%`);

    if (error) {
      console.error("Awards DELETE error:", error);
      return noStoreJson(
        { error: "Error al reiniciar la votación." },
        500
      );
    }

    return noStoreJson({ success: true });
  } catch (err) {
    console.error("Awards DELETE exception:", err);
    return noStoreJson({ error: "Error inesperado al reiniciar." }, 500);
  }
}
