import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PlanCalendario } from "./PlanCalendario";
import { ShoppingCart } from "lucide-react";
import { agruparPadecimientos } from "@/lib/dieta/padecimientos-texto";

export default async function RecetaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();
  const supabase = await createClient();

  const { data: receta } = await supabase
    .from("recetas")
    .select(
      "id, patient_id, patient_name, fecha_inicio_dieta, padecimientos, nutrientes, observaciones, objetivo_peso, nivel_actividad, calorias_objetivo_dia, peso_kg"
    )
    .eq("id", id)
    .single();

  if (!receta || receta.patient_id !== user.id) {
    notFound();
  }

  const { data: comidas } = await supabase
    .from("receta_plan_comidas")
    .select(
      `id, fecha, tipo_comida, hora, cantidad_texto,
       productos_dieta ( marca, nombre_producto, imagen_url, ingredientes_texto, modo_preparacion, porcion_gramos,
         calorias_kcal, proteina_g, carbohidratos_g, grasa_g, fibra_g, azucar_g, sodio_mg, colesterol_mg, potasio_mg )`
    )
    .eq("receta_id", id)
    .order("fecha", { ascending: true })
    .order("hora", { ascending: true });

  const { data: catalogoPiezas } = await supabase
    .from("productos_compra")
    .select("palabra_clave, gramos_por_pieza, nombre_pieza")
    .eq("activo", true)
    .not("gramos_por_pieza", "is", null);

  const agrupados = agruparPadecimientos(
    receta.padecimientos as { nombre: string; grupo?: "prioridad" | "tendencia" | null }[] | null
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="p-4 max-w-2xl mx-auto">
        <div className="flex items-start justify-between mb-1">
          <h1 className="text-xl font-semibold text-slate-900">
            Mi dieta de 30 días{receta.patient_name ? ` de ${receta.patient_name}` : ""}
          </h1>
          <Link
            href={`/paciente/receta/${receta.id}/mandado`}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white text-xs font-medium px-3 py-1.5 shrink-0 ml-3 hover:bg-emerald-700"
          >
            <ShoppingCart className="w-3.5 h-3.5" /> Mi mandado
          </Link>
        </div>
        {agrupados.tieneGrupos ? (
          <div className="mb-4 space-y-0.5">
            {agrupados.prioridad.length > 0 && (
              <p className="text-sm text-slate-600">
                <span className="font-semibold">Prioridad:</span>{" "}
                {agrupados.prioridad.join(", ")}
              </p>
            )}
            {agrupados.tendencia.length > 0 && (
              <p className="text-sm text-slate-500">
                <span className="font-semibold">Tendencia:</span>{" "}
                {agrupados.tendencia.join(", ")}
              </p>
            )}
          </div>
        ) : (
          agrupados.plano.length > 0 && (
            <p className="text-sm text-slate-500 mb-4">{agrupados.plano.join(", ")}</p>
          )
        )}
        <PlanCalendario
          fechaInicio={receta.fecha_inicio_dieta as string}
          objetivoPeso={(receta.objetivo_peso as string | null) ?? "mantener"}
          nivelActividad={(receta.nivel_actividad as string | null) ?? "sedentario"}
          caloriasObjetivoDia={(receta.calorias_objetivo_dia as number | null) ?? null}
          pesoKg={(receta.peso_kg as number | null) ?? null}
          catalogoPiezas={catalogoPiezas ?? []}
          comidas={(comidas ?? []).map((c) => {
          const producto = Array.isArray(c.productos_dieta)
            ? c.productos_dieta[0]
            : c.productos_dieta;
          return {
            id: c.id,
            fecha: c.fecha,
            tipo_comida: c.tipo_comida,
            hora: c.hora,
            cantidad_texto: c.cantidad_texto,
            producto_marca: producto?.marca ?? null,
            producto_nombre: producto?.nombre_producto ?? null,
            producto_imagen: producto?.imagen_url ?? null,
            producto_ingredientes: producto?.ingredientes_texto ?? null,
            producto_preparacion: producto?.modo_preparacion ?? null,
            producto_porcion_gramos: producto?.porcion_gramos ?? null,
            calorias_kcal: producto?.calorias_kcal ?? null,
            proteina_g: producto?.proteina_g ?? null,
            carbohidratos_g: producto?.carbohidratos_g ?? null,
            grasa_g: producto?.grasa_g ?? null,
            fibra_g: producto?.fibra_g ?? null,
            azucar_g: producto?.azucar_g ?? null,
            sodio_mg: producto?.sodio_mg ?? null,
            colesterol_mg: producto?.colesterol_mg ?? null,
            potasio_mg: producto?.potasio_mg ?? null,
          };
        })}
        />
      </div>
    </div>
  );
}
