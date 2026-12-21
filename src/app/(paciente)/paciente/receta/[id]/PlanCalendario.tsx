"use client";

import { useMemo, useState } from "react";
import {
  GlassWater,
  Sunrise,
  UtensilsCrossed,
  Cookie,
  Moon,
  Leaf,
  Footprints,
  ChevronDown,
  ChevronUp,
  Flame,
  Target,
  CheckCircle2,
} from "lucide-react";

interface Comida {
  id: string;
  fecha: string;
  tipo_comida: string;
  hora: string;
  cantidad_texto: string | null;
  producto_marca: string | null;
  producto_nombre: string | null;
  producto_imagen: string | null;
  producto_ingredientes: string | null;
  producto_preparacion: string | null;
  producto_porcion_gramos: number | null;
  calorias_kcal: number | null;
  proteina_g: number | null;
  carbohidratos_g: number | null;
  grasa_g: number | null;
  fibra_g: number | null;
  azucar_g: number | null;
  sodio_mg: number | null;
  colesterol_mg: number | null;
  potasio_mg: number | null;
}

function round(n: number) {
  return Math.round(n * 10) / 10;
}

const TIPO_ICONOS: Record<string, typeof GlassWater> = {
  jugo: GlassWater,
  desayuno: Sunrise,
  comida: UtensilsCrossed,
  snack: Cookie,
  cena: Moon,
  te: Leaf,
};

const TIPO_ETIQUETAS: Record<string, string> = {
  jugo: "Jugo de la mañana",
  desayuno: "Desayuno",
  comida: "Comida",
  snack: "Snack",
  cena: "Cena",
  te: "Té de la noche",
};

const NIVEL_ACTIVIDAD_ETIQUETAS: Record<string, string> = {
  sedentario: "Sedentario",
  ligero: "Actividad ligera",
  moderado: "Actividad moderada",
  activo: "Activo",
  muy_activo: "Muy activo",
};

const OBJETIVO_ETIQUETAS: Record<string, string> = {
  bajar_peso: "Bajar de peso",
  mantener: "Mantener peso",
  aumentar_masa: "Aumentar masa",
};

// Hora sugerida para la caminata recomendada: al final de la tarde, entre el
// snack y la cena -- un horario comun y facil de sostener para la mayoria de
// los pacientes.
const HORA_CAMINATA = "18:00:00";

function formatoDiaCorto(fechaISO: string) {
  const [y, m, d] = fechaISO.split("-").map(Number);
  const fecha = new Date(y, m - 1, d);
  return fecha.toLocaleDateString("es-MX", { weekday: "short", day: "2-digit", month: "short" });
}

function hoyISO() {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(
    hoy.getDate()
  ).padStart(2, "0")}`;
}

interface CatalogoPieza {
  palabra_clave: string;
  gramos_por_pieza: number;
  nombre_pieza: string | null;
}

// Si el producto de una comida coincide con exactamente un ingrediente del
// catalogo que tiene una equivalencia practica (ej. "1 pieza de pollo = 150 g"),
// mostramos esa equivalencia junto a la cantidad. Si coincide con varios (un
// platillo con mas de un ingrediente convertible) no mostramos nada, para no
// inventar una conversion que no seria exacta.
function equivalenciaPractica(
  ingredientesTexto: string | null,
  porcionGramos: number | null,
  catalogoPiezas: CatalogoPieza[]
): string | null {
  if (!ingredientesTexto || !porcionGramos) return null;
  const texto = ingredientesTexto.toLowerCase();
  const coincidencias = catalogoPiezas.filter((p) => texto.includes(p.palabra_clave.toLowerCase()));
  if (coincidencias.length !== 1) return null;
  const { gramos_por_pieza, nombre_pieza } = coincidencias[0];
  if (!gramos_por_pieza) return null;
  const piezas = Math.max(1, Math.round(porcionGramos / gramos_por_pieza));
  const nombre = nombre_pieza ?? "pieza";
  return `≈ ${piezas} ${nombre}${piezas === 1 ? "" : "s"}`;
}

// Quita del texto de ingredientes las palabras que son solo "como cortarlo"
// (picado, rallado, en trozos...), para que "Lo que puedes consumir" diga
// nada mas el ingrediente y su cantidad -- el como prepararlo/cortarlo ya
// se explica aparte en "Receta recomendada". Solo se quitan palabras que
// describen una forma de cortar, nunca el ingrediente en si.
const PALABRAS_DE_CORTE =
  /\b(picad[oa]s?|rallad[oa]s?|machacad[oa]s?|en\s+trozos?|en\s+rodajas?|en\s+cubos?|en\s+bastones?)\b/gi;

function paraConsumo(textoIngredientes: string): string {
  return textoIngredientes
    .split(",")
    .map((clausula) =>
      clausula
        .replace(PALABRAS_DE_CORTE, "")
        .replace(/\s{2,}/g, " ")
        .trim()
    )
    .filter(Boolean)
    .join(", ");
}

export function PlanCalendario({
  fechaInicio,
  comidas,
  objetivoPeso,
  nivelActividad,
  caloriasObjetivoDia,
  pesoKg,
  catalogoPiezas = [],
}: {
  fechaInicio: string;
  comidas: Comida[];
  objetivoPeso?: string | null;
  nivelActividad?: string | null;
  caloriasObjetivoDia?: number | null;
  pesoKg?: number | null;
  catalogoPiezas?: CatalogoPieza[];
}) {
  const dias = useMemo(() => {
    const porDia = new Map<string, Comida[]>();
    for (const c of comidas) {
      if (!porDia.has(c.fecha)) porDia.set(c.fecha, []);
      porDia.get(c.fecha)!.push(c);
    }
    return Array.from(porDia.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [comidas]);

  const hoy = hoyISO();
  const diaInicialIdx = Math.max(
    0,
    dias.findIndex(([fecha]) => fecha >= hoy)
  );

  const [diaSeleccionado, setDiaSeleccionado] = useState(
    dias[diaInicialIdx]?.[0] ?? dias[0]?.[0] ?? null
  );
  const [comidaAbierta, setComidaAbierta] = useState<string | null>(null);

  if (dias.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Todavía no hay un plan de comidas generado para esta receta.
      </p>
    );
  }

  const comidasDelDia = dias.find(([fecha]) => fecha === diaSeleccionado)?.[1] ?? [];

  const totalesDia = comidasDelDia.reduce(
    (acc, c) => ({
      calorias: acc.calorias + (c.calorias_kcal ?? 0),
      proteina: acc.proteina + (c.proteina_g ?? 0),
      carbohidratos: acc.carbohidratos + (c.carbohidratos_g ?? 0),
      grasa: acc.grasa + (c.grasa_g ?? 0),
    }),
    { calorias: 0, proteina: 0, carbohidratos: 0, grasa: 0 }
  );
  const hayDatosNutricionales = totalesDia.calorias > 0 || totalesDia.proteina > 0;

  const recomendarCaminata = nivelActividad === "sedentario";

  // Diferencia entre lo que el dia le da y lo que necesita, para mostrar si
  // esta dentro de lo esperado para su objetivo.
  const diferenciaCalorias =
    caloriasObjetivoDia != null && hayDatosNutricionales
      ? totalesDia.calorias - caloriasObjetivoDia
      : null;
  const dentroDeRango = diferenciaCalorias != null && Math.abs(diferenciaCalorias) <= 250;

  return (
    <div>
      <p className="text-xs text-slate-400 mb-3">
        Dieta vigente desde el {formatoDiaCorto(fechaInicio)} · 30 días
        {pesoKg != null && <> · Peso: {pesoKg} kg</>}
        {objetivoPeso && objetivoPeso !== "mantener" && (
          <> · Objetivo: {OBJETIVO_ETIQUETAS[objetivoPeso] ?? objetivoPeso}</>
        )}
      </p>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {dias.map(([fecha]) => {
          const activo = fecha === diaSeleccionado;
          const esHoy = fecha === hoy;
          return (
            <button
              key={fecha}
              onClick={() => {
                setDiaSeleccionado(fecha);
                setComidaAbierta(null);
              }}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs text-center font-medium transition-colors ${
                activo
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:border-emerald-300"
              }`}
            >
              {formatoDiaCorto(fecha)}
              {esHoy && (
                <div className={`text-[10px] ${activo ? "text-emerald-100" : "text-emerald-600"}`}>
                  Hoy
                </div>
              )}
            </button>
          );
        })}
      </div>

      {hayDatosNutricionales && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm mb-4 overflow-hidden">
          {caloriasObjetivoDia != null && (
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-100">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Target className="w-3.5 h-3.5" />
                Tu objetivo del día: <span className="font-medium text-slate-700">{round(caloriasObjetivoDia)} kcal</span>
              </div>
              {dentroDeRango && (
                <div className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Dentro de tu meta
                </div>
              )}
            </div>
          )}
          <div className="grid grid-cols-4 gap-2 p-4 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-emerald-700">
                <Flame className="w-3.5 h-3.5" />
                <p className="text-base font-semibold">{round(totalesDia.calorias)}</p>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">kcal/día</p>
            </div>
            <div>
              <p className="text-base font-semibold text-slate-800">{round(totalesDia.proteina)} g</p>
              <p className="text-[10px] text-slate-400 mt-0.5">proteína</p>
            </div>
            <div>
              <p className="text-base font-semibold text-slate-800">
                {round(totalesDia.carbohidratos)} g
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">carbohidratos</p>
            </div>
            <div>
              <p className="text-base font-semibold text-slate-800">{round(totalesDia.grasa)} g</p>
              <p className="text-[10px] text-slate-400 mt-0.5">grasa</p>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {comidasDelDia.map((c) => {
          const abierta = comidaAbierta === c.id;
          const tieneProducto = !!c.producto_nombre;
          const Icono = TIPO_ICONOS[c.tipo_comida] ?? UtensilsCrossed;
          const equivalencia = equivalenciaPractica(
            c.producto_ingredientes,
            c.producto_porcion_gramos,
            catalogoPiezas
          );

          return (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm"
            >
              <button
                className="w-full flex items-center justify-between p-3.5 text-left"
                onClick={() => setComidaAbierta(abierta ? null : c.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                    <Icono className="w-4.5 h-4.5 text-emerald-700" strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="font-medium text-sm text-slate-800">
                      {TIPO_ETIQUETAS[c.tipo_comida] ?? c.tipo_comida}
                    </p>
                    <p className="text-xs text-slate-400">
                      {c.hora?.slice(0, 5)} hrs
                      {equivalencia && (
                        <span className="text-emerald-600 font-medium"> · {equivalencia}</span>
                      )}
                    </p>
                  </div>
                </div>
                {abierta ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {abierta && (
                <div className="p-3.5 border-t border-slate-100 bg-slate-50">
                  {tieneProducto ? (
                    c.producto_preparacion ? (
                      <div>
                        {c.producto_ingredientes && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 mb-2">
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-1">
                              <Leaf className="w-3.5 h-3.5" /> Lo que puedes consumir
                            </p>
                            <p className="text-sm text-emerald-900">
                              {paraConsumo(c.producto_ingredientes)}
                            </p>
                          </div>
                        )}
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">
                            <UtensilsCrossed className="w-3.5 h-3.5" /> Receta recomendada
                          </p>
                          {c.producto_nombre && (
                            <p className="text-sm font-semibold text-amber-900 mb-1">
                              {c.producto_nombre}
                            </p>
                          )}
                          {c.producto_ingredientes && (
                            <p className="text-sm text-amber-800 mb-1.5">
                              {c.producto_ingredientes}
                            </p>
                          )}
                          <p className="text-sm text-amber-900">{c.producto_preparacion}</p>
                        </div>
                        <NutricionBadges comida={c} />
                      </div>
                    ) : (
                      <div>
                        <div className="flex gap-3 items-center">
                          {c.producto_imagen && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={c.producto_imagen}
                              alt={c.producto_nombre ?? ""}
                              className="w-16 h-16 object-cover rounded-lg border border-slate-200 bg-white"
                            />
                          )}
                          <div>
                            <p className="font-medium text-sm text-slate-800">
                              {c.producto_marca ? `${c.producto_marca} — ` : ""}
                              {c.producto_nombre}
                            </p>
                            {c.cantidad_texto && (
                              <p className="text-sm text-slate-600">{c.cantidad_texto}</p>
                            )}
                          </div>
                        </div>
                        <NutricionBadges comida={c} />
                      </div>
                    )
                  ) : (
                    <p className="text-sm text-slate-500">
                      Tu terapeuta todavía no asigna un producto para esta comida.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {recomendarCaminata && (
          <div className="rounded-xl border border-sky-100 bg-sky-50 overflow-hidden">
            <div className="flex items-center gap-3 p-3.5">
              <div className="w-9 h-9 rounded-full bg-sky-100 flex items-center justify-center shrink-0">
                <Footprints className="w-4.5 h-4.5 text-sky-700" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-medium text-sm text-slate-800">Caminata recomendada</p>
                <p className="text-xs text-slate-400">{HORA_CAMINATA.slice(0, 5)} hrs</p>
              </div>
            </div>
            <div className="px-3.5 pb-3.5">
              <p className="text-sm text-slate-600">
                20 a 30 minutos de caminata a paso ligero. Como tu nivel de actividad registrado es{" "}
                {(NIVEL_ACTIVIDAD_ETIQUETAS[nivelActividad ?? ""] ?? "sedentario").toLowerCase()},
                esta caminata diaria ayuda bastante a tu progreso sin necesitar más que un espacio
                para caminar.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NutricionBadges({ comida }: { comida: Comida }) {
  const datos: { label: string; valor: number | null; unidad: string }[] = [
    { label: "Calorías", valor: comida.calorias_kcal, unidad: "kcal" },
    { label: "Proteína", valor: comida.proteina_g, unidad: "g" },
    { label: "Carbs", valor: comida.carbohidratos_g, unidad: "g" },
    { label: "Grasa", valor: comida.grasa_g, unidad: "g" },
    { label: "Fibra", valor: comida.fibra_g, unidad: "g" },
    { label: "Azúcar", valor: comida.azucar_g, unidad: "g" },
    { label: "Sodio", valor: comida.sodio_mg, unidad: "mg" },
    { label: "Colesterol", valor: comida.colesterol_mg, unidad: "mg" },
    { label: "Potasio", valor: comida.potasio_mg, unidad: "mg" },
  ].filter((d) => d.valor !== null && d.valor !== undefined);

  if (datos.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mt-3">
      {datos.map((d) => (
        <span
          key={d.label}
          className="text-[11px] rounded-full bg-white border border-slate-200 text-slate-600 px-2 py-0.5"
        >
          {d.label}: <span className="font-medium text-slate-800">{round(d.valor as number)} {d.unidad}</span>
        </span>
      ))}
    </div>
  );
}
