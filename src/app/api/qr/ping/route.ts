import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export async function GET() {
  const start = Date.now();
  try {
    const { data, error } = await supabase
      .from("dynamic_qrs")
      .select("id")
      .limit(1);

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          timestamp: new Date().toISOString(),
          ms: Date.now() - start,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Supabase ping exitoso. Base de datos activa y despierta.",
      timestamp: new Date().toISOString(),
      ms: Date.now() - start,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Error desconocido",
        timestamp: new Date().toISOString(),
        ms: Date.now() - start,
      },
      { status: 500 }
    );
  }
}
