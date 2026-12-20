import { createAdminClient } from "@/lib/supabase/admin";

const DIAS_PLAN = 30;

const HORAS: Record<string, string> = {
  jugo: "07:00:00",
  desayuno: "08:00:00",
  comida: "13:30:00",
  snack: "17:30:00",
  cena: "20:00:00",
  te: "21:30:00",
};

const TIPOS_COMIDA = ["jugo", "desayuno", "comida", "snack", "cena", "te"] as const;
type TipoComida = (typeof TIPOS_COMIDA)[number];

interface ProductoElegible {
  id: string;
  porcion_cantidad: string | null;
  prioridad: boolean; // true si aporta algun nutriente que al paciente le falta
  esPlatillo: boolean; // true si es una receta completa (alimentos.grupo = 'platillo')
}

/**
 * Genera (o regenera) el plan de 30 dias de comidas de una receta, cruzando
 * los padecimientos y nutrientes marcados contra el catalogo de productos_dieta.
 *
 * Un producto SOLO se considera apto si, para CADA padecimiento marcado, existe
 * una fila en producto_padecimiento con apto=true. Si falta la fila para algun
 * padecimiento marcado (no esta clasificado todavia) o esta marcada apto=false,
 * el producto se excluye -- por seguridad, nunca se asume que algo es apto.
 */
export async function generarPlanComidas(recetaId: string) {
  const admin = createAdminClient();

  const { data: receta, error: recetaErr } = await admin
    .from("recetas")
    .select("id, fecha_inicio_dieta, padecimientos, nutrientes")
    .eq("id", recetaId)
    .single();
  if (recetaErr || !receta) throw new Error("Receta no encontrada");

  const padecimientoIds: string[] = (receta.padecimientos ?? []).map(
    (p: { id: string }) => p.id
  );
  const nutrienteIds: string[] = (receta.nutrientes ?? []).map(
    (n: { id: string }) => n.id
  );

  // 1) Catalogo de productos activos + su alimento (para saber tipos_comida y grupo)
  const { data: productos } = await admin
    .from("productos_dieta")
    .select("id, porcion_cantidad, alimento_id, alimentos(tipos_comida, grupo)")
    .eq("activo", true);

  const productosList = productos ?? [];

  // 2) Aptitud por padecimiento (solo si hay padecimientos marcados)
  const aptosPorProducto = new Map<string, Set<string>>();
  if (padecimientoIds.length > 0 && productosList.length > 0) {
    const { data: filas } = await admin
      .from("producto_padecimiento")
      .select("producto_id, padecimiento_id, apto")
      .in(
        "producto_id",
        productosList.map((p) => p.id)
      )
      .in("padecimiento_id", padecimientoIds);
    for (const fila of filas ?? []) {
      if (!fila.apto) continue;
      if (!aptosPorProducto.has(fila.producto_id)) {
        aptosPorProducto.set(fila.producto_id, new Set());
      }
      aptosPorProducto.get(fila.producto_id)!.add(fila.padecimiento_id);
    }
  }

  // 3) Que productos aportan los nutrientes que al paciente le faltan (para priorizar)
  const productosPrioritarios = new Set<string>();
  if (nutrienteIds.length > 0 && productosList.length > 0) {
    const { data: filasNutriente } = await admin
      .from("producto_nutriente")
      .select("producto_id")
      .in(
        "producto_id",
        productosList.map((p) => p.id)
      )
      .in("nutriente_id", nutrienteIds);
    for (const fila of filasNutriente ?? []) {
      productosPrioritarios.add(fila.producto_id);
    }
  }

  // 4) Armar bolsas de productos elegibles por tipo de comida
  const bolsas: Record<TipoComida, ProductoElegible[]> = {
    jugo: [],
    desayuno: [],
    comida: [],
    snack: [],
    cena: [],
    te: [],
  };

  for (const prod of productosList) {
    if (padecimientoIds.length > 0) {
      const aptos = aptosPorProducto.get(prod.id);
      const cumpleTodos =
        !!aptos && padecimientoIds.every((id) => aptos.has(id));
      if (!cumpleTodos) continue;
    }
    const alimento = Array.isArray(prod.alimentos)
      ? prod.alimentos[0]
      : (prod.alimentos as { tipos_comida: string[]; grupo: string | null } | null);
    const tipos = (alimento?.tipos_comida ?? []) as string[];
    const esPlatillo = alimento?.grupo === "platillo";
    for (const tipo of tipos) {
      if (TIPOS_COMIDA.includes(tipo as TipoComida)) {
        bolsas[tipo as TipoComida].push({
          id: prod.id,
          porcion_cantidad: prod.porcion_cantidad,
          prioridad: productosPrioritarios.has(prod.id),
          esPlatillo,
        });
      }
    }
  }

  // Las recetas completas (platillos: proteina + verdura + preparacion, no un
  // ingrediente suelto) van primero en la rotacion -- los ingredientes sueltos
  // viejos (ej. "Queso panela" solo) quedan como respaldo para cuando el
  // catalogo de recetas todavia no cubre la combinacion de padecimientos del
  // paciente, en vez de desaparecer de golpe.
  for (const tipo of TIPOS_COMIDA) {
    bolsas[tipo].sort(
      (a, b) =>
        Number(b.esPlatillo) - Number(a.esPlatillo) ||
        Number(b.prioridad) - Number(a.prioridad)
    );
  }

  // 5) Borrar plan anterior de esta receta (si se regenera) y armar el nuevo
  await admin.from("receta_plan_comidas").delete().eq("receta_id", recetaId);

  const fechaInicio = new Date(
    (receta.fecha_inicio_dieta as string) ?? new Date().toISOString()
  );

  const filasPlan: {
    receta_id: string;
    fecha: string;
    tipo_comida: TipoComida;
    hora: string;
    producto_id: string | null;
    cantidad_texto: string | null;
  }[] = [];

  for (let dia = 0; dia < DIAS_PLAN; dia++) {
    const fecha = new Date(fechaInicio);
    fecha.setDate(fecha.getDate() + dia);
    const fechaStr = fecha.toISOString().slice(0, 10);

    for (const tipo of TIPOS_COMIDA) {
      const bolsa = bolsas[tipo];
      const elegido = bolsa.length > 0 ? bolsa[dia % bolsa.length] : null;
      filasPlan.push({
        receta_id: recetaId,
        fecha: fechaStr,
        tipo_comida: tipo,
        hora: HORAS[tipo],
        producto_id: elegido?.id ?? null,
        cantidad_texto: elegido?.porcion_cantidad ?? null,
      });
    }
  }

  const { error: insertErr } = await admin
    .from("receta_plan_comidas")
    .insert(filasPlan);
  if (insertErr) throw new Error(insertErr.message);

  return { dias: DIAS_PLAN, comidas: filasPlan.length };
}
