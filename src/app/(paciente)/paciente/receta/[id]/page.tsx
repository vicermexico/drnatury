import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PlanCalendario } from "./PlanCalendario";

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
    .select("id, patient_id, fecha_inicio_dieta, padecimientos, nutrientes, observaciones")
    .eq("id", id)
    .single();

  if (!receta || receta.patient_id !== user.id) {
    notFound();
  }

  const { data: comidas } = await supabase
    .from("receta_plan_comidas")
    .select(
      `id, fecha, tipo_comida, hora, cantidad_texto,
       productos_dieta ( marca, nombre_producto, imagen_url, ingredientes_texto, modo_preparacion,
         calorias_kcal, proteina_g, carbohidratos_g, grasa_g, fibra_g, azucar_g, sodio_mg, colesterol_mg, potasio_mg )`
    )
    .eq("receta_id", id)
    .order("fecha", { ascending: true })
    .order("hora", { ascending: true });

  const padecimientosNombres = Array.isArray(receta.padecimientos)
    ? (receta.padecimientos as { nombre: string }[]).map((p) => p.nombre)
    : [];

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold mb-1">Mi dieta de 30 días</h1>
      {padecimientosNombres.length > 0 && (
        <p className="text-sm text-gray-500 mb-4">{padecimientosNombres.join(", ")}</p>
      )}
      <PlanCalendario
        fechaInicio={receta.fecha_inicio_dieta as string}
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
  );
}
