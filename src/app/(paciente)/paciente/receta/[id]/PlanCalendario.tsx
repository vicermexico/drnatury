"use client";

import { useMemo, useState } from "react";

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

const ETIQUETAS: Record<string, string> = {
  jugo: "🥤 Jugo de la mañana",
  desayuno: "🌅 Desayuno",
  comida: "🍽️ Comida",
  snack: "🥨 Snack",
  cena: "🌙 Cena",
  te: "🍵 Té de la noche",
};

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

export function PlanCalendario({
  fechaInicio,
  comidas,
}: {
  fechaInicio: string;
  comidas: Comida[];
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
      <p className="text-sm text-gray-500">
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

  return (
    <div>
      <p className="text-xs text-gray-400 mb-2">
        Dieta vigente desde el {formatoDiaCorto(fechaInicio)} · 30 días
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
              className={`shrink-0 rounded-lg border px-3 py-2 text-xs text-center ${
                activo ? "bg-green-600 text-white border-green-600" : "bg-white"
              } ${esHoy && !activo ? "border-green-500 text-green-700" : ""}`}
            >
              {formatoDiaCorto(fecha)}
              {esHoy && <div className="text-[10px]">Hoy</div>}
            </button>
          );
        })}
      </div>

      {hayDatosNutricionales && (
        <div className="grid grid-cols-4 gap-2 mb-4 rounded-lg border bg-green-50 p-3 text-center">
          <div>
            <p className="text-sm font-semibold text-green-800">{round(totalesDia.calorias)}</p>
            <p className="text-[10px] text-gray-500">kcal/día</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-green-800">{round(totalesDia.proteina)} g</p>
            <p className="text-[10px] text-gray-500">proteína</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-green-800">
              {round(totalesDia.carbohidratos)} g
            </p>
            <p className="text-[10px] text-gray-500">carbs</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-green-800">{round(totalesDia.grasa)} g</p>
            <p className="text-[10px] text-gray-500">grasa</p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {comidasDelDia.map((c) => {
          const abierta = comidaAbierta === c.id;
          const tieneProducto = !!c.producto_nombre;
          return (
            <div key={c.id} className="rounded-lg border overflow-hidden">
              <button
                className="w-full flex items-center justify-between p-3 text-left"
                onClick={() => setComidaAbierta(abierta ? null : c.id)}
              >
                <div>
                  <p className="font-medium">{ETIQUETAS[c.tipo_comida] ?? c.tipo_comida}</p>
                  <p className="text-xs text-gray-400">{c.hora?.slice(0, 5)} hrs</p>
                </div>
                <span className="text-gray-400">{abierta ? "▲" : "▼"}</span>
              </button>
              {abierta && (
                <div className="p-3 border-t bg-gray-50">
                  {tieneProducto ? (
                    c.producto_preparacion ? (
                      <div>
                        <p className="font-medium text-sm mb-1">{c.producto_nombre}</p>
                        {c.producto_ingredientes && (
                          <p className="text-sm text-gray-700 mb-2">
                            <span className="font-medium">Ingredientes: </span>
                            {c.producto_ingredientes}
                          </p>
                        )}
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Preparación: </span>
                          {c.producto_preparacion}
                        </p>
                        {c.cantidad_texto && (
                          <p className="text-xs text-gray-400 mt-2">{c.cantidad_texto}</p>
                        )}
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
                              className="w-16 h-16 object-cover rounded-md border bg-white"
                            />
                          )}
                          <div>
                            <p className="font-medium text-sm">
                              {c.producto_marca ? `${c.producto_marca} — ` : ""}
                              {c.producto_nombre}
                            </p>
                            {c.cantidad_texto && (
                              <p className="text-sm text-gray-600">{c.cantidad_texto}</p>
                            )}
                          </div>
                        </div>
                        <NutricionBadges comida={c} />
                      </div>
                    )
                  ) : (
                    <p className="text-sm text-gray-500">
                      Tu terapeuta todavía no asigna un producto para esta comida.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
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
    <div className="flex flex-wrap gap-1.5 mt-2">
      {datos.map((d) => (
        <span
          key={d.label}
          className="text-[11px] rounded-full bg-green-100 text-green-800 px-2 py-0.5"
        >
          {d.label}: {round(d.valor as number)} {d.unidad}
        </span>
      ))}
    </div>
  );
}
