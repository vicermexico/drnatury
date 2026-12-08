import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";

// Endpoint publico (sin login) de la pagina /ubicacion. Guarda el pin y
// regresa el numero de referencia que la persona manda por WhatsApp.
//
// Usa el cliente admin porque RLS solo deja leer a MASTER: con la llave
// publica se podria insertar, pero no leer de vuelta numero_referencia.

function esNumeroEnRango(valor: unknown, min: number, max: number): valor is number {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= min && valor <= max;
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`ubicacion-rapida:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const latitud = body?.latitud;
  const longitud = body?.longitud;
  const precision = body?.precision_metros;

  if (!esNumeroEnRango(latitud, -90, 90) || !esNumeroEnRango(longitud, -180, 180)) {
    return NextResponse.json({ error: "INVALID_COORDINATES" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("whatsapp_ubicaciones_rapidas")
    .insert({
      latitud,
      longitud,
      precision_metros: esNumeroEnRango(precision, 0, Number.MAX_VALUE) ? precision : null,
    })
    .select("numero_referencia")
    .single();

  if (error || !data) {
    console.error("[ubicacion-rapida] no se pudo guardar:", error?.message);
    return NextResponse.json({ error: "SAVE_FAILED" }, { status: 500 });
  }

  return NextResponse.json({ numero_referencia: data.numero_referencia }, { status: 201 });
}
