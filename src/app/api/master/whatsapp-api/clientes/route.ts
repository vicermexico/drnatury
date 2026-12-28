import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { guardRole } from "@/lib/auth/api-guard";
import { checkRateLimit } from "@/lib/rate-limit";

// Clientes del "Asistente WhatsApp" por API (ver migracion
// whatsapp_api_clientes) -- cada cliente es UN NEGOCIO distinto (no
// solo DrNatury), con su propio numero de WhatsApp API y sus propios
// bots por servicio. Esto es la pantalla de entrada de
// /master/whatsapp-api, antes de elegir con cual cliente trabajar.
export async function GET() {
  const { error } = await guardRole("MASTER");
  if (error) return error;

  const admin = createAdminClient();
  const { data, error: dbErr } = await admin
    .from("whatsapp_api_clientes")
    .select("id, nombre")
    .order("nombre");

  if (dbErr) return NextResponse.json({ error: "DB_ERROR", message: dbErr.message }, { status: 500 });
  return NextResponse.json({ clientes: data ?? [] });
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`whatsapp-api-clientes:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const { error } = await guardRole("MASTER");
  if (error) return error;

  const body = (await request.json().catch(() => ({}))) as { nombre?: string };
  const nombre = (body.nombre ?? "").trim();
  if (!nombre) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });

  const admin = createAdminClient();
  const { data, error: dbErr } = await admin
    .from("whatsapp_api_clientes")
    .insert({ nombre })
    .select("id, nombre")
    .single();

  if (dbErr) return NextResponse.json({ error: "DB_ERROR", message: dbErr.message }, { status: 500 });
  return NextResponse.json({ cliente: data });
}

export async function PATCH(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`whatsapp-api-clientes:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const { error } = await guardRole("MASTER");
  if (error) return error;

  const body = (await request.json().catch(() => ({}))) as { id?: string; nombre?: string };
  const id = (body.id ?? "").trim();
  const nombre = (body.nombre ?? "").trim();
  if (!id || !nombre) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });

  const admin = createAdminClient();
  const { error: dbErr } = await admin.from("whatsapp_api_clientes").update({ nombre }).eq("id", id);

  if (dbErr) return NextResponse.json({ error: "DB_ERROR", message: dbErr.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
