import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Registra que el paciente (o la terapeuta/master desde el panel del
// paciente) ya compró un producto del mandado. Mientras hoy <= cubre_hasta,
// calcularMandado ya no vuelve a pedir ese producto para esta receta.
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    receta_id?: string;
    palabra_clave?: string;
    dias_cobertura?: number;
    gramos_comprados?: number;
    costo?: number;
  };

  const { receta_id, palabra_clave, dias_cobertura, gramos_comprados, costo } = body;
  if (!receta_id || !palabra_clave || !dias_cobertura || !gramos_comprados || costo == null) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const admin = createAdminClient();

  const { data: receta } = await admin
    .from("recetas")
    .select("id, patient_id")
    .eq("id", receta_id)
    .single();
  if (!receta) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const { data: profile } = await admin.from("profiles").select("roles").eq("id", user.id).single();
  const roles = (profile?.roles ?? []) as string[];
  const esStaff = roles.some((r) => ["MASTER", "ASISTENTE", "TERAPEUTA"].includes(r));
  const esElPaciente = receta.patient_id === user.id;

  if (!esStaff && !esElPaciente) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const cubreHasta = new Date();
  cubreHasta.setDate(cubreHasta.getDate() + Math.max(1, Math.round(dias_cobertura)));
  const cubreHastaISO = cubreHasta.toISOString().slice(0, 10);

  const { data: compra, error } = await admin
    .from("compras_mandado")
    .insert({
      patient_id: receta.patient_id,
      receta_id: receta.id,
      palabra_clave,
      gramos_cubiertos: gramos_comprados,
      costo,
      cubre_hasta: cubreHastaISO,
      registrado_por: user.id,
    })
    .select("id, cubre_hasta")
    .single();

  if (error) return NextResponse.json({ error: "DB_ERROR", message: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, cubre_hasta: compra.cubre_hasta });
}
