import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { agruparPadecimientos } from "@/lib/dieta/padecimientos-texto";

const DURACION_PLAN_DIAS = 30;

function formatoRangoPlan(fechaInicioISO: string) {
  const [y, m, d] = fechaInicioISO.split("-").map(Number);
  const inicio = new Date(y, m - 1, d);
  const fin = new Date(y, m - 1, d + (DURACION_PLAN_DIAS - 1));

  const opciones: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" };
  const inicioTexto = inicio.toLocaleDateString("es-MX", opciones);
  const finTexto = fin.toLocaleDateString("es-MX", { ...opciones, year: "numeric" });

  return `Ver tu plan de ${DURACION_PLAN_DIAS} días del ${inicioTexto} al ${finTexto}`;
}

export default async function PacienteRecetasPage() {
  const user = await requireAuth();
  const supabase = await createClient();

  const { data: recetas } = await supabase
    .from("recetas")
    .select("id, created_at, fecha_inicio_dieta, padecimientos, nutrientes, patient_name")
    .eq("patient_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold mb-4">Mi receta / dieta</h1>

      {(!recetas || recetas.length === 0) && (
        <p className="text-sm text-gray-500">
          Todavía no tienes una receta generada. Pregúntale a tu terapeuta en tu próxima cita.
        </p>
      )}

      <div className="space-y-3">
        {(recetas ?? []).map((r, idx) => {
          const agrupados = agruparPadecimientos(r.padecimientos);
          const rangoTexto = r.fecha_inicio_dieta
            ? formatoRangoPlan(r.fecha_inicio_dieta as string)
            : null;
          return (
            <Link
              key={r.id}
              href={`/paciente/receta/${r.id}`}
              className="block rounded-xl border border-green-200 bg-gradient-to-br from-green-50 to-green-100 p-4 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-green-900">
                    {idx === 0 ? "🌿 Dieta actual" : "📋 Dieta anterior"}
                    {r.patient_name ? ` de ${r.patient_name}` : ""}
                  </p>
                  {rangoTexto && (
                    <p className="text-sm text-green-700 mt-1">{rangoTexto}</p>
                  )}
                </div>
                <span className="text-green-500 text-lg">›</span>
              </div>
              {agrupados.tieneGrupos ? (
                <div className="mt-2 space-y-0.5">
                  {agrupados.prioridad.length > 0 && (
                    <p className="text-xs text-green-800">
                      <span className="font-semibold">Prioridad:</span>{" "}
                      {agrupados.prioridad.join(", ")}
                    </p>
                  )}
                  {agrupados.tendencia.length > 0 && (
                    <p className="text-xs text-green-600">
                      <span className="font-semibold">Tendencia:</span>{" "}
                      {agrupados.tendencia.join(", ")}
                    </p>
                  )}
                </div>
              ) : (
                agrupados.plano.length > 0 && (
                  <p className="text-xs text-green-600 mt-2">{agrupados.plano.join(", ")}</p>
                )
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
