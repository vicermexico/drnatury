import { createAdminClient } from "@/lib/supabase/admin";
import { PadecimientosConfig } from "./PadecimientosConfig";
import { PendientesRevision } from "./PendientesRevision";

async function getPadecimientos() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("padecimientos")
    .select("id, nombre, recomendacion, orden")
    .eq("pendiente_revision", false)
    .order("orden")
    .order("nombre");
  return data ?? [];
}

async function getPendientes() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("padecimientos")
    .select("id, nombre, created_at")
    .eq("pendiente_revision", true)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export default async function MasterRecetasPage() {
  const [padecimientos, pendientes] = await Promise.all([
    getPadecimientos(),
    getPendientes(),
  ]);
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Recetas</h1>
        <p className="text-sm text-gray-500 mt-1">
          Da de alta cada padecimiento (ej. Riñón) y sus recomendaciones (ej. jugos a
          tomar, una por línea). El terapeuta las va a ver al llenar la receta de un
          paciente.
        </p>
      </div>
      <PendientesRevision initialPendientes={pendientes} />
      <PadecimientosConfig initialPadecimientos={padecimientos} />
    </div>
  );
}
