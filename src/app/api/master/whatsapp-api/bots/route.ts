import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { guardRole } from "@/lib/auth/api-guard";
import { checkRateLimit } from "@/lib/rate-limit";

// Bots por servicio de un cliente del "Asistente WhatsApp" por API (ver
// migracion whatsapp_api_clientes/whatsapp_api_bots). Por ejemplo, el
// cliente "DrNatury" podria tener el bot "Consultas" y el bot "Pomada",
// cada uno con su propia configuracion mas adelante (perfil, bienvenida,
// mensajes automaticos, ubicaciones, correcciones, recordatorios...).
export async function GET(request: NextRequest) {
  const { error } = await guardRole("MASTER");
  if (error) return error;

  const clienteId = request.nextUrl.searchParams.get("clienteId")?.trim();
  if (!clienteId) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });

  const admin = createAdminClient();
  const { data, error: dbErr } = await admin
    .from("whatsapp_api_bots")
    .select("id, nombre")
    .eq("cliente_id", clienteId)
    .order("nombre");

  if (dbErr) return NextResponse.json({ error: "DB_ERROR", message: dbErr.message }, { status: 500 });
  return NextResponse.json({ bots: data ?? [] });
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`whatsapp-api-bots:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const { error } = await guardRole("MASTER");
  if (error) return error;

  const body = (await request.json().catch(() => ({}))) as { clienteId?: string; nombre?: string };
  const clienteId = (body.clienteId ?? "").trim();
  const nombre = (body.nombre ?? "").trim();
  if (!clienteId || !nombre) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });

  const admin = createAdminClient();
  const { data, error: dbErr } = await admin
    .from("whatsapp_api_bots")
    .insert({ cliente_id: clienteId, nombre })
    .select("id, nombre")
    .single();

  if (dbErr) return NextResponse.json({ error: "DB_ERROR", message: dbErr.message }, { status: 500 });
  return NextResponse.json({ bot: data });
}

export async function PATCH(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`whatsapp-api-bots:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const { error } = await guardRole("MASTER");
  if (error) return error;

  const body = (await request.json().catch(() => ({}))) as { id?: string; nombre?: string };
  const id = (body.id ?? "").trim();
  const nombre = (body.nombre ?? "").trim();
  if (!id || !nombre) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });

  const admin = createAdminClient();
  const { error: dbErr } = await admin.from("whatsapp_api_bots").update({ nombre }).eq("id", id);

  if (dbErr) return NextResponse.json({ error: "DB_ERROR", message: dbErr.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
