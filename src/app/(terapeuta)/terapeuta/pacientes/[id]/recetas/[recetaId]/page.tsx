import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getRecetaParaStaff } from "@/lib/dieta/staff-receta";
import { PlanCalendario } from "@/app/(paciente)/paciente/receta/[id]/PlanCalendario";
import { ArrowLeft, ShoppingCart } from "lucide-react";

export default async function TerapeutaRecetaDetallePage({
  params,
}: {
  params: Promise<{ id: string; recetaId: string }>;
}) {
  const { id, recetaId } = await params;
  await requireRole("TERAPEUTA");

  const data = await getRecetaParaStaff(recetaId, id);
  if (!data) notFound();

  const { receta, padecimientosNombres, catalogoPiezas, comidas } = data;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="p-4 max-w-2xl mx-auto">
        <Link
          href={`/terapeuta/pacientes/${id}`}
          className="inline-flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al paciente
        </Link>
        <div className="flex items-start justify-between mb-1">
          <h1 className="text-xl font-semibold text-slate-900">Dieta de 30 días</h1>
          <Link
            href={`/terapeuta/pacientes/${id}/recetas/${recetaId}/mandado`}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white text-xs font-medium px-3 py-1.5 shrink-0 ml-3 hover:bg-emerald-700"
          >
            <ShoppingCart className="w-3.5 h-3.5" /> Mandado
          </Link>
        </div>
        {padecimientosNombres.length > 0 && (
          <p className="text-sm text-slate-500 mb-4">{padecimientosNombres.join(", ")}</p>
        )}
        <PlanCalendario
          fechaInicio={receta.fecha_inicio_dieta as string}
          objetivoPeso={(receta.objetivo_peso as string | null) ?? "mantener"}
          nivelActividad={(receta.nivel_actividad as string | null) ?? "sedentario"}
          caloriasObjetivoDia={(receta.calorias_objetivo_dia as number | null) ?? null}
          pesoKg={(receta.peso_kg as number | null) ?? null}
          catalogoPiezas={catalogoPiezas}
          comidas={comidas}
        />
      </div>
    </div>
  );
}
