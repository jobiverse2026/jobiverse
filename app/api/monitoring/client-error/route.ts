import { NextResponse } from "next/server";
import { z } from "zod";
import { adminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const schema = z.object({ type: z.string().max(64), message: z.string().max(2000), path: z.string().max(500), source: z.string().max(1000).optional(), line: z.number().optional(), column: z.number().optional(), stack: z.string().max(8000).optional(), userAgent: z.string().max(1000).optional() });

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host && new URL(origin).host !== host) return NextResponse.json({ ok: false }, { status: 403 });
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > 20000) return NextResponse.json({ ok: false }, { status: 413 });
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
    const { error } = await adminSupabase.from("client_error_events").insert({ event_type: parsed.data.type, message: parsed.data.message, path: parsed.data.path, source: parsed.data.source ?? null, line_number: parsed.data.line ?? null, column_number: parsed.data.column ?? null, stack: parsed.data.stack ?? null, user_agent: parsed.data.userAgent ?? null });
    if (error) console.error("Client error monitoring write failed", error.message);
    return NextResponse.json({ ok: !error }, { status: error ? 503 : 202 });
  } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
}
