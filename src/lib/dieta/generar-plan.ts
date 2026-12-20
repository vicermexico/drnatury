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
type NivelActividad = "sedentario" | "ligero" | "moderado" | "activo" | "muy_activo";

// Factores de actividad fisica estandar (metodo Harris-Benedict/Mifflin)
// para pasar de metabolismo basal (BMR) a gasto energetico total (TDEE).
const FACTOR_ACTIVIDAD: Record<NivelActividad, number> = {
  sedentario: 1.2, // poco o nada de ejercicio
  ligero: 1.375, // ejercicio ligero 1-3 dias/semana
  moderado: 1.55, // ejercicio moderado 3-5 dias/semana
  activo: 1.725, // ejercicio intenso 6-7 dias/semana
  muy_activo: 1.9, // ejercicio muy intenso o trabajo fisico
};

// Que tan grande es cada tiempo de comida dentro del total del dia, para
// repartir las calorias objetivo del dia entre desayuno/comida/snack/cena
// (jugo y te no tienen dato de calorias en el catalogo, asi que no entran
// en el reparto).
const PESO_CALORICO_TIPO: Partial<Record<TipoComida, number>> = {
  desayuno: 0.25,
  comida: 0.35,
  snack: 0.15,
  cena: 0.25,
};

function calcularEdad(fechaNacimientoISO: string): number | null {
  const nacimiento = new Date(fechaNacimientoISO);
  if (Number.isNaN(nacimiento.getTime())) return null;
  const hoy = new Date();
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const diffMes = hoy.getMonth() - nacimiento.getMonth();
  if (diffMes < 0 || (diffMes === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
  return edad > 0 && edad < 120 ? edad : null;
}

/**
 * Calcula las calorias diarias objetivo con la formula de Mifflin-St Jeor
 * (estandar en nutricion clinica para estimar gasto energetico), ajustadas
 * por el objetivo de peso del paciente. Devuelve null si falta algun dato
 * (peso, estatura o fecha de nacimiento) -- en ese caso el generador usa el
 * respaldo mas simple de "mas ligero / mas calorico" por mediana, sin
 * inventar un numero de calorias sin base real.
 */
function calcularCaloriasObjetivoDia(opts: {
  pesoKg: number | null;
  estaturaCm: number | null;
  fechaNacimiento: string | null;
  sexo: string | null;
  nivelActividad: NivelActividad;
  objetivo: ObjetivoPeso;
}): number | null {
  const { pesoKg, estaturaCm, fechaNacimiento, sexo, nivelActividad, objetivo } = opts;
  if (!pesoKg || !estaturaCm || !fechaNacimiento) return null;
  const edad = calcularEdad(fechaNacimiento);
  if (edad == null) return null;

  const bmr =
    sexo === "M"
      ? 10 * pesoKg + 6.25 * estaturaCm - 5 * edad + 5
      : 10 * pesoKg + 6.25 * estaturaCm - 5 * edad - 161;

  const tdee = bmr * FACTOR_ACTIVIDAD[nivelActividad];

  // Piso minimo de seguridad: no bajar de un rango clinicamente razonable
  // aunque el deficit calculado fuera mayor.
  const pisoMinimo = sexo === "M" ? 1500 : 1200;

  if (objetivo === "bajar_peso") return Math.max(pisoMinimo, tdee - 500);
  if (objetivo === "aumentar_masa") return tdee + 400;
  return tdee;
}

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
    .select(
      "id, fecha_inicio_dieta, padecimientos, nutrientes, objetivo_peso, nivel_actividad, patient_id, peso_kg, estatura_cm, fecha_nacimiento"
    )
    .eq("id", recetaId)
    .single();
  if (recetaErr || !receta) throw new Error("Receta no encontrada");

  const objetivoPeso: ObjetivoPeso =
    receta.objetivo_peso === "bajar_peso" || receta.objetivo_peso === "aumentar_masa"
      ? receta.objetivo_peso
      : "mantener";

  const NIVELES_ACTIVIDAD = ["sedentario", "ligero", "moderado", "activo", "muy_activo"] as const;
  const nivelActividad: NivelActividad = NIVELES_ACTIVIDAD.includes(receta.nivel_actividad)
    ? receta.nivel_actividad
    : "sedentario";

  // Sexo biologico del paciente (para la formula de Mifflin-St Jeor): vive en
  // el perfil, no en la receta.
  let sexoPaciente: string | null = null;
  if (receta.patient_id) {
    const { data: perfil } = await admin
      .from("profiles")
      .select("sex, birth_date")
      .eq("id", receta.patient_id)
      .maybeSingle();
    sexoPaciente = perfil?.sex ?? null;
    if (!receta.fecha_nacimiento && perfil?.birth_date) {
      receta.fecha_nacimiento = perfil.birth_date;
    }
  }

  const caloriasObjetivoDia = calcularCaloriasObjetivoDia({
    pesoKg: (receta.peso_kg as number | null) ?? null,
    estaturaCm: (receta.estatura_cm as number | null) ?? null,
    fechaNacimiento: (receta.fecha_nacimiento as string | null) ?? null,
    sexo: sexoPaciente,
    nivelActividad,
    objetivo: objetivoPeso,
  });

  // Guardamos el numero calculado en la propia receta para que la pantalla
  // del paciente lo pueda mostrar (objetivo del dia vs. lo que el plan le
  // da) sin tener que rehacer el calculo ahi.
  await admin
    .from("recetas")
    .update({ calorias_objetivo_dia: caloriasObjetivoDia })
    .eq("id", recetaId);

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

  // Ajuste calorico por objetivo de peso. Esto FILTRA cada bolsa -- no solo
  // la reordena -- porque la rotacion por modulo visita tarde o temprano
  // todo lo que quede en la bolsa, asi que para que el objetivo realmente
  // cambie el perfil calorico del plan hay que quitar las opciones que no
  // encajan. Los ingredientes sueltos de respaldo (no son "platillo") nunca
  // se filtran por calorias, y si el filtro dejara la bolsa sin ningun
  // platillo, se usa la bolsa completa sin filtrar para no dejar esa comida
  // vacia.
  if (objetivoPeso !== "mantener") {
    for (const tipo of TIPOS_COMIDA) {
      const pesoTipo = PESO_CALORICO_TIPO[tipo];
      const objetivoTipoKcal =
        caloriasObjetivoDia != null && pesoTipo ? caloriasObjetivoDia * pesoTipo : null;

      let filtrada: ProductoElegible[];

      if (objetivoTipoKcal != null) {
        // Tenemos peso, estatura, edad y sexo del paciente: calculamos un
        // numero real de calorias objetivo para este tiempo de comida y nos
        // quedamos con los platillos mas cercanos a ese numero (dentro de un
        // +/-40% de tolerancia, para no exigir una precision irreal).
        const conDistancia = bolsas[tipo]
          .filter((p) => p.esPlatillo && p.calorias != null)
          .map((p) => ({
            p,
            distancia: Math.abs((p.calorias as number) - objetivoTipoKcal),
          }))
          .sort((a, b) => a.distancia - b.distancia);

        const tolerancia = objetivoTipoKcal * 0.4;
        const dentroDeTolerancia = conDistancia.filter((x) => x.distancia <= tolerancia);
        const elegidos = (dentroDeTolerancia.length > 0 ? dentroDeTolerancia : conDistancia).map(
          (x) => x.p
        );
        const sueltos = bolsas[tipo].filter((p) => !p.esPlatillo);
        filtrada = [...elegidos, ...sueltos];
      } else {
        // Respaldo sin datos suficientes del paciente: nos quedamos con la
        // mitad mas ligera o mas calorica de ese tipo, segun el objetivo,
        // usando la mediana como corte (sin inventar un numero de calorias).
        const caloriasPlatillos = bolsas[tipo]
          .filter((p) => p.esPlatillo && p.calorias != null)
          .map((p) => p.calorias as number)
          .sort((a, b) => a - b);

        if (caloriasPlatillos.length === 0) continue;
        const mediana = caloriasPlatillos[Math.floor(caloriasPlatillos.length / 2)];

        filtrada = bolsas[tipo].filter((p) => {
          if (!p.esPlatillo || p.calorias == null) return true;
          return objetivoPeso === "bajar_peso" ? p.calorias <= mediana : p.calorias >= mediana;
        });
      }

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
