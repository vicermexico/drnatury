import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { guardRole } from "@/lib/auth/api-guard";
import { generarPlanComidas } from "@/lib/dieta/generar-plan";

interface SeleccionSimple {
  id: string;
  nombre: string;
  grupo?: "prioridad" | "tendencia";
}

// Padecimiento "En General": alimentos basicos y seguros que sirven de
// punto de partida conservador para cualquier padecimiento nuevo que una
// terapeuta escriba y que todavia no este clasificado en el catalogo.
const PADECIMIENTO_EN_GENERAL_ID = "d59ccda8-8c60-4276-a18b-28c9aec83bfe";

const NIVELES_ACTIVIDAD_VALIDOS = ["sedentario", "ligero", "moderado", "activo", "muy_activo"];

export async function POST(request: NextRequest) {
  const { error, userId } = await guardRole("TERAPEUTA");
  if (error) return error;

  const body = (await request.json().catch(() => ({}))) as {
    patient_id?: string;
    patient_name?: string;
    patient_phone?: string;
    fecha_nacimiento?: string | null;
    estatura_cm?: number | null;
    peso_kg?: number | null;
    objetivo_peso?: "bajar_peso" | "mantener" | "aumentar_masa";
    nivel_actividad?: "sedentario" | "ligero" | "moderado" | "activo" | "muy_activo";
    padecimientos?: SeleccionSimple[];
    padecimiento_nuevo_nombre?: string | null;
    nutrientes?: SeleccionSimple[];
    productos_necesarios?: string | null;
    observaciones?: string | null;
  };

  const patientId = body.patient_id?.trim();
  const patientName = body.patient_name?.trim();
  const patientPhone = body.patient_phone?.trim();
  if (!patientId || !patientName || !patientPhone) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Si la terapeuta escribio un padecimiento que no esta en la lista,
  // lo damos de alta como "pendiente de revisar" y le copiamos, como punto
  // de partida seguro, los mismos alimentos basicos de "En General" -- asi
  // la dieta no sale vacia mientras el master investiga y afina ese
  // padecimiento con productos especificos.
  let padecimientosFinal: SeleccionSimple[] = body.padecimientos ?? [];
  const nombreNuevo = body.padecimiento_nuevo_nombre?.trim();

  if (nombreNuevo) {
    const { data: existente } = await admin
      .from("padecimientos")
      .select("id, nombre")
      .ilike("nombre", nombreNuevo)
      .maybeSingle();

    let padecimientoNuevo: { id: string; nombre: string };

    if (existente) {
      padecimientoNuevo = existente;
    } else {
      const { data: creado, error: crearErr } = await admin
        .from("padecimientos")
        .insert({
          nombre: nombreNuevo,
          pendiente_revision: true,
          creado_por_terapeuta_id: userId,
        })
        .select("id, nombre")
        .single();

      if (crearErr || !creado) {
        return NextResponse.json(
          { error: "DB_ERROR", message: crearErr?.message || "No se pudo crear el padecimiento nuevo" },
          { status: 500 }
        );
      }
      padecimientoNuevo = creado;

      // Copiar los alimentos aptos de "En General" como base conservadora.
      const { data: baseGeneral } = await admin
        .from("producto_padecimiento")
        .select("producto_id")
        .eq("padecimiento_id", PADECIMIENTO_EN_GENERAL_ID)
        .eq("apto", true);

      if (baseGeneral && baseGeneral.length > 0) {
        await admin.from("producto_padecimiento").insert(
          baseGeneral.map((fila) => ({
            producto_id: fila.producto_id,
            padecimiento_id: padecimientoNuevo.id,
            apto: true,
          }))
        );
      }
    }

    // Un padecimiento escrito a mano (no viene del informe del escáner, no
    // trae grupo propio) se clasifica como "tendencia" por default -- el
    // master puede reclasificarlo despues si hace falta.
    padecimientosFinal = [...padecimientosFinal, { ...padecimientoNuevo, grupo: "tendencia" }];
  }

  const { data, error: dbErr } = await admin
    .from("recetas")
    .insert({
      therapist_id: userId,
      patient_id: patientId,
      patient_name: patientName,
      patient_phone: patientPhone,
      fecha_nacimiento: body.fecha_nacimiento || null,
      estatura_cm: body.estatura_cm ?? null,
      peso_kg: body.peso_kg ?? null,
      objetivo_peso:
        body.objetivo_peso === "bajar_peso" || body.objetivo_peso === "aumentar_masa"
          ? body.objetivo_peso
          : "mantener",
      nivel_actividad: NIVELES_ACTIVIDAD_VALIDOS.includes(body.nivel_actividad ?? "")
        ? body.nivel_actividad
        : "sedentario",
      padecimientos: padecimientosFinal,
      nutrientes: body.nutrientes ?? [],
      productos_necesarios: body.productos_necesarios?.trim() || null,
      observaciones: body.observaciones?.trim() || null,
    })
    .select()
    .single();

  if (dbErr) return NextResponse.json({ error: "DB_ERROR", message: dbErr.message }, { status: 500 });

  try {
    await generarPlanComidas(data.id);
  } catch (e) {
    // La receta ya quedo guardada; si falla el armado del plan lo avisamos
    // pero no tumbamos la respuesta -- se puede regenerar despues.
    return NextResponse.json({ ...data, plan_error: (e as Error).message });
  }

  return NextResponse.json(data);
}
