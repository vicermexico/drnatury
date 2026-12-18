import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RecetaForm } from "./RecetaForm";

export default async function RecetaPage() {
  await requireAuth();
  const supabase = await createClient();

  const { data: padecimientos } = await supabase
    .from("padecimientos")
    .select("id, nombre")
    .eq("pendiente_revision", false)
    .order("orden", { ascending: true })
    .order("nombre", { ascending: true });

  const { data: nutrientes } = await supabase
    .from("nutrientes")
    .select("id, nombre, tipo")
    .order("orden", { ascending: true })
    .order("nombre", { ascending: true });

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold mb-4">Nueva receta / dieta</h1>
      <RecetaForm
        padecimientos={padecimientos ?? []}
        nutrientes={nutrientes ?? []}
      />
    </div>
  );
}
