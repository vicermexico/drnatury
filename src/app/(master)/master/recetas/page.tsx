import { createAdminClient } from "@/lib/supabase/admin";
import { PendientesRevision } from "./PendientesRevision";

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
  const pendientes = await getPendientes();
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Recetas</h1>
        <p className="text-sm text-gray-500 mt-1">
          Aquí aparecen los padecimientos nuevos que una terapeuta escribió a mano
          porque no los encontró en la lista, para que los revises.
        </p>
      </div>
      <PendientesRevision initialPendientes={pendientes} />
    </div>
  );
}
