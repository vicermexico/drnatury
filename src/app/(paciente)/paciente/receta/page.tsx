import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function PacienteRecetasPage() {
  const user = await requireAuth();
  const supabase = await createClient();

  const { data: recetas } = await supabase
    .from("recetas")
    .select("id, created_at, fecha_inicio_dieta, padecimientos, nutrientes")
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
          const padecimientosNombres = Array.isArray(r.padecimientos)
            ? r.padecimientos.map((p: { nombre: string }) => p.nombre).join(", ")
            : "";
          const fecha = new Date(r.created_at as string).toLocaleDateString("es-MX", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          });
          return (
            <Link
              key={r.id}
              href={`/paciente/receta/${r.id}`}
              className="block rounded-lg border p-3 hover:bg-gray-50"
            >
              <div className="flex items-center justify-between">
                <p className="font-medium">
                  {idx === 0 ? "📋 Dieta actual" : "📋 Dieta anterior"}
                </p>
                <span className="text-xs text-gray-400">{fecha}</span>
              </div>
              {padecimientosNombres && (
                <p className="text-sm text-gray-600 mt-1">{padecimientosNombres}</p>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
