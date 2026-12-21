import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  calcularMandado,
  type ComidaParaMandado,
  type ComprasVigentes,
  type ProductoCompraCatalogo,
} from "@/lib/dieta/mandado-calculo";

// Helpers compartidos para que el staff (terapeuta/master) pueda ver la
// receta y el mandado de CUALQUIER paciente desde el panel de pacientes
// (sin el candado de "solo el dueño de la receta puede verla" que sí
// aplica en las rutas (paciente)/*, protegidas por rol en el middleware).
// Usan el cliente admin porque, a diferencia del paciente, el staff no
// tiene por qué estar autenticado como ese patient_id.

export async function getRecetaParaStaff(recetaId: string, patientId: string) {
  const admin = createAdminClient();

  const { data: receta } = await admin
    .from("recetas")
    .select(
      "id, patient_id, fecha_inicio_dieta, padecimientos, nutrientes, observaciones, objetivo_peso, nivel_actividad, calorias_objetivo_dia, peso_kg, created_at"
    )
    .eq("id", recetaId)
    .single();

  if (!receta || receta.patient_id !== patientId) return null;

  const { data: comidas } = await admin
    .from("receta_plan_comidas")
    .select(
      `id, fecha, tipo_comida, hora, cantidad_texto,
       productos_dieta ( marca, nombre_producto, imagen_url, ingredientes_texto, modo_preparacion, porcion_gramos,
         calorias_kcal, proteina_g, carbohidratos_g, grasa_g, fibra_g, azucar_g, sodio_mg, colesterol_mg, potasio_mg )`
    )
    .eq("receta_id", recetaId)
    .order("fecha", { ascending: true })
    .order("hora", { ascending: true });

  const { data: catalogoPiezas } = await admin
    .from("productos_compra")
    .select("palabra_clave, gramos_por_pieza, nombre_pieza")
    .eq("activo", true)
    .not("gramos_por_pieza", "is", null);

  const padecimientosNombres = Array.isArray(receta.padecimientos)
    ? (receta.padecimientos as { nombre: string }[]).map((p) => p.nombre)
    : [];

  return {
    receta,
    padecimientosNombres,
    catalogoPiezas: catalogoPiezas ?? [],
    comidas: (comidas ?? []).map((c) => {
      const producto = Array.isArray(c.productos_dieta) ? c.productos_dieta[0] : c.productos_dieta;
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
    }),
  };
}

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

export async function getMandadoParaStaff(recetaId: string, patientId: string) {
  const admin = createAdminClient();

  const { data: receta } = await admin
    .from("recetas")
    .select("id, patient_id, fecha_inicio_dieta")
    .eq("id", recetaId)
    .single();

  if (!receta || receta.patient_id !== patientId) return null;

  const { data: comidasRaw } = await admin
    .from("receta_plan_comidas")
    .select(
      `fecha, productos_dieta ( porcion_gramos, ingredientes_texto, marca, imagen_url, alimentos ( grupo ) )`
    )
    .eq("receta_id", recetaId)
    .order("fecha", { ascending: true });

  const { data: catalogoRaw } = await admin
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

  const { data: comprasRaw } = await admin
    .from("compras_mandado")
    .select("palabra_clave, cubre_hasta")
    .eq("patient_id", patientId)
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
      producto_marca: !esPlatillo ? producto?.marca ?? null : null,
      producto_imagen_url: !esPlatillo ? producto?.imagen_url ?? null : null,
    };
  });

  const fechaInicio = receta.fecha_inicio_dieta as string | null;
  const hoy = hoyISO();
  const inicioVentana = fechaInicio && fechaInicio > hoy ? fechaInicio : fechaInicio ?? hoy;

  return {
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
}
