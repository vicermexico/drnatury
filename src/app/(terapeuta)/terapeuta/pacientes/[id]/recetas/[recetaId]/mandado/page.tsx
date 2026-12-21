import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getMandadoParaStaff } from "@/lib/dieta/staff-receta";
import { MandadoClient } from "@/app/(paciente)/paciente/receta/[id]/mandado/MandadoClient";
import { ArrowLeft, ShoppingCart } from "lucide-react";

export default async function TerapeutaMandadoPage({
  params,
}: {
  params: Promise<{ id: string; recetaId: string }>;
}) {
  const { id, recetaId } = await params;
  await requireRole("TERAPEUTA");

  const datos = await getMandadoParaStaff(recetaId, id);
  if (!datos) notFound();

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="p-4 max-w-2xl mx-auto">
        <Link
          href={`/terapeuta/pacientes/${id}/recetas/${recetaId}`}
          className="inline-flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a la dieta
        </Link>

        <div className="flex items-center gap-2 mb-1">
          <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-4.5 h-4.5 text-white" strokeWidth={2} />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Mandado</h1>
        </div>
        <p className="text-sm text-slate-500 mb-5">
          Lo que necesita comprar el paciente según su plan, con marca, tienda y costo sugeridos.
        </p>

        <MandadoClient datos={datos} recetaId={recetaId} />
      </div>
    </div>
  );
}
