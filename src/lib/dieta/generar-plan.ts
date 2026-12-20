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

type ObjetivoPeso = "bajar_peso" | "mantener" | "aumentar_masa";

interface ProductoElegible {
  id: string;
  porcion_cantidad: string | null;
  prioridad: boolean; // true si aporta algun nutriente que al paciente le falta
  esPlatillo: boolean; // true si es una receta completa (alimentos.grupo = 'platillo')
  calorias: number | null;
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
    .select("id, fecha_inicio_dieta, padecimientos, nutrientes, objetivo_peso")
    .eq("id", recetaId)
    .single();
  if (recetaErr || !receta) throw new Error("Receta no encontrada");

  const objetivoPeso: ObjetivoPeso =
    receta.objetivo_peso === "bajar_peso" || receta.objetivo_peso === "aumentar_masa"
      ? receta.objetivo_peso
      : "mantener";

  const padecimientoIds: string[] = (receta.padecimientos ?? []).map(
    (p: { id: string }) => p.id
  );
  const nutrienteIds: string[] = (receta.nutrientes ?? []).map(
    (n: { id: string }) => n.id
  );

  // 1) Catalogo de productos activos + su alimento (para saber tipos_comida y grupo)
  const { data: productos } = await admin
    .from("productos_dieta")
    .select("id, porcion_cantidad, alimento_id, calorias_kcal, alimentos(tipos_comida, grupo)")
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
          calorias: prod.calorias_kcal,
        });
      }
    }
  }

  // Si el paciente necesita bajar de peso o aumentar masa, sesgamos cada
  // bolsa hacia los platillos mas ligeros o mas caloricos de ese tipo de
  // comida (usando la mediana de calorias de los platillos de ese tipo como
  // corte). Esto FILTRA la bolsa -- no solo la reordena -- porque la
  // rotacion por modulo visita tarde o temprano todo lo que quede en la
  // bolsa, asi que para que el objetivo realmente cambie el perfil calorico
  // del plan hay que quitar las opciones que no encajan. Los ingredientes
  // sueltos de respaldo (no son "platillo") nunca se filtran por calorias,
  // y si el filtro dejara la bolsa sin ningun platillo, se usa la bolsa
  // completa sin filtrar para no dejar esa comida vacia.
  if (objetivoPeso !== "mantener") {
    for (const tipo of TIPOS_COMIDA) {
      const caloriasPlatillos = bolsas[tipo]
        .filter((p) => p.esPlatillo && p.calorias != null)
        .map((p) => p.calorias as number)
        .sort((a, b) => a - b);

      if (caloriasPlatillos.length === 0) continue;

      const mediana = caloriasPlatillos[Math.floor(caloriasPlatillos.length / 2)];

      const filtrada = bolsas[tipo].filter((p) => {
        if (!p.esPlatillo || p.calorias == null) return true;
        return objetivoPeso === "bajar_peso"
          ? p.calorias <= mediana
          : p.calorias >= mediana;
      });

      const quedanPlatillos = filtrada.some((p) => p.esPlatillo);
      if (quedanPlatillos) bolsas[tipo] = filtrada;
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
