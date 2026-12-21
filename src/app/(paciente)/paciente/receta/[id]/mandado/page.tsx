import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import {
  calcularMandado,
  type ComidaParaMandado,
  type ComprasVigentes,
  type ProductoCompraCatalogo,
} from "@/lib/dieta/mandado-calculo";
import { MandadoClient } from "./MandadoClient";

function sumarDias(fechaISO: string, dias: number) {
  const [y, m, d] = fechaISO.split("-").map(Number);
  const fecha = new Date(y, m - 1, d);
  fecha.setDate(fecha.getDate() + dias);
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(
    fecha.getDate()
  ).padStart(2, "0")}`;
}

function hoyISO() {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(
    hoy.getDate()
  ).padStart(2, "0")}`;
}

export default async function MiMandadoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAuth();
  const supabase = await createClient();

  const { data: receta } = await supabase
    .from("recetas")
    .select("id, patient_id, fecha_inicio_dieta")
    .eq("id", id)
    .single();

  if (!receta || receta.patient_id !== user.id) {
    notFound();
  }

  const { data: comidasRaw } = await supabase
    .from("receta_plan_comidas")
    .select(
      `fecha, productos_dieta ( porcion_gramos, ingredientes_texto, marca, imagen_url, alimentos ( grupo ) )`
    )
    .eq("receta_id", id)
    .order("fecha", { ascending: true });

  const { data: catalogoRaw } = await supabase
    .from("productos_compra")
    .select(
      "id, palabra_clave, nombre_generico, marca_sugerida, tienda_sugerida, presentacion, costo_estimado_mxn, categoria, imagen_url, gramos_por_presentacion, gramos_por_pieza, nombre_pieza, precios_tienda, es_empacado, presentaciones"
    )
    .eq("activo", true);

  const catalogo: ProductoCompraCatalogo[] = (catalogoRaw ?? []).map((p) => ({
    ...p,
    costo_estimado_mxn: Number(p.costo_estimado_mxn),
    precios_tienda: (p.precios_tienda as Record<string, number> | null) ?? null,
    presentaciones:
      (p.presentaciones as { gramos: number; precio: number; nombre: string }[] | null) ?? null,
  }));

  // Compras que el paciente ya marco "ya lo compré" y siguen vigentes
  // (todavia le alcanza), para no volver a pedirlas en este mandado.
  const { data: comprasRaw } = await supabase
    .from("compras_mandado")
    .select("palabra_clave, cubre_hasta")
    .eq("patient_id", user.id)
    .gte("cubre_hasta", hoyISO());

  const comprasVigentes: ComprasVigentes = new Map(
    (comprasRaw ?? []).map((c) => [c.palabra_clave, { cubreHasta: c.cubre_hasta as string }])
  );

  const comidas: ComidaParaMandado[] = (comidasRaw ?? []).map((c) => {
    const producto = Array.isArray(c.productos_dieta) ? c.productos_dieta[0] : c.productos_dieta;
    const alimento = producto
      ? Array.isArray(producto.alimentos)
        ? producto.alimentos[0]
        : producto.alimentos
      : null;
    const esPlatillo = alimento?.grupo === "platillo";
    return {
      fecha: c.fecha as string,
      porcion_gramos: producto?.porcion_gramos ?? null,
      ingredientes_texto: producto?.ingredientes_texto ?? null,
      es_platillo: esPlatillo,
      // Solo tiene sentido usar la marca/foto real del plan cuando la
      // comida es un alimento individual (no un platillo compuesto de
      // varios ingredientes con su propia foto generica "Receta casera").
      producto_marca: !esPlatillo ? producto?.marca ?? null : null,
      producto_imagen_url: !esPlatillo ? producto?.imagen_url ?? null : null,
    };
  });

  const fechaInicio = receta.fecha_inicio_dieta as string | null;
  const hoy = hoyISO();
  const inicioVentana = fechaInicio && fechaInicio > hoy ? fechaInicio : fechaInicio ?? hoy;

  const datos = {
    semana: calcularMandado(
      comidas.filter((c) => c.fecha >= inicioVentana && c.fecha < sumarDias(inicioVentana, 7)),
      catalogo,
      7,
      comprasVigentes
    ),
    quincena: calcularMandado(
      comidas.filter((c) => c.fecha >= inicioVentana && c.fecha < sumarDias(inicioVentana, 15)),
      catalogo,
      15,
      comprasVigentes
    ),
    mes: calcularMandado(
      comidas.filter((c) => c.fecha >= inicioVentana && c.fecha < sumarDias(inicioVentana, 30)),
      catalogo,
      30,
      comprasVigentes
    ),
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="p-4 max-w-2xl mx-auto">
        <Link
          href={`/paciente/receta/${id}`}
          className="inline-flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a mi dieta
        </Link>

        <div className="flex items-center gap-2 mb-1">
          <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-4.5 h-4.5 text-white" strokeWidth={2} />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Mi mandado</h1>
        </div>
        <p className="text-sm text-slate-500 mb-5">
          Lo que necesitas comprar según tu plan, con marca, tienda y costo sugeridos.
        </p>

        <MandadoClient datos={datos} recetaId={id} />
      </div>
    </div>
  );
}
