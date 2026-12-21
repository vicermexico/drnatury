"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X, Store, Sparkles, Package, Check } from "lucide-react";
import type { MandadoCalculado } from "@/lib/dieta/mandado-calculo";
import { TIENDAS } from "@/lib/dieta/mandado-calculo";
import { iconoIlustrativo, COLOR_POR_CATEGORIA } from "@/lib/dieta/mandado-iconos";

const ETIQUETA_CATEGORIA: Record<string, string> = {
  proteina: "Proteínas",
  lacteo: "Lácteos",
  carbohidrato: "Carbohidratos",
  grasa: "Grasas y semillas",
  fruta: "Frutas",
  verdura: "Verduras",
  bebida: "Bebidas",
  otro: "Otros",
};

const ORDEN_CATEGORIA = [
  "proteina",
  "lacteo",
  "carbohidrato",
  "fruta",
  "verdura",
  "grasa",
  "bebida",
  "otro",
];

const PERIODOS = [
  { key: "semana", label: "Semana" },
  { key: "quincena", label: "Quincena" },
  { key: "mes", label: "Mes" },
] as const;

type PeriodoKey = (typeof PERIODOS)[number]["key"];

function moneda(n: number) {
  return `$${n.toLocaleString("es-MX", { maximumFractionDigits: 0 })}`;
}

function formatFecha(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { day: "numeric", month: "long" });
}

export function MandadoClient({
  datos,
  recetaId,
}: {
  datos: Record<PeriodoKey, MandadoCalculado>;
  // Se usa para registrar "ya lo compré" (POST /api/mandado/compras).
  // Si no se manda (compatibilidad), el botón no aparece.
  recetaId?: string;
}) {
  const router = useRouter();
  const [periodo, setPeriodo] = useState<PeriodoKey>("semana");
  const [imagenAmpliada, setImagenAmpliada] = useState<{ url: string; nombre: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();
  // Productos que el paciente ya fue marcando mientras hace el súper (ej.
  // "ya lo eché al carrito"). Es solo un estado local de esta pantalla --
  // no se guarda nada hasta que le dé al botón "Ya lo compré", que es
  // cuando se manda a /api/mandado/compras todo lo marcado de un jalón.
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());

  const actual = datos[periodo];

  function cambiarPeriodo(p: PeriodoKey) {
    setPeriodo(p);
    setSeleccionados(new Set());
  }

  function toggleSeleccion(palabraClave: string) {
    setSeleccionados((prev) => {
      const siguiente = new Set(prev);
      if (siguiente.has(palabraClave)) siguiente.delete(palabraClave);
      else siguiente.add(palabraClave);
      return siguiente;
    });
  }

  function marcarSeleccionadosComoComprados() {
    if (!recetaId || seleccionados.size === 0) return;
    const paraMarcar = actual.productos.filter((p) => seleccionados.has(p.palabra_clave));
    startTransition(async () => {
      await Promise.all(
        paraMarcar.map((p) =>
          fetch("/api/mandado/compras", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              receta_id: recetaId,
              palabra_clave: p.palabra_clave,
              dias_cobertura: p.diasCobertura ?? 7,
              gramos_comprados: p.totalGramos,
              costo: p.costoTotal,
            }),
          })
        )
      );
      setSeleccionados(new Set());
      router.refresh();
    });
  }

  const porCategoria = new Map<string, typeof actual.productos>();
  for (const p of actual.productos) {
    if (!porCategoria.has(p.categoria)) porCategoria.set(p.categoria, []);
    porCategoria.get(p.categoria)!.push(p);
  }

  const hayEstimados = actual.productos.some((p) => p.estimadoPorPlatillo);

  return (
    <div className={seleccionados.size > 0 ? "pb-40" : undefined}>
      <div className="flex gap-2 mb-5">
        {PERIODOS.map((p) => (
          <button
            key={p.key}
            onClick={() => cambiarPeriodo(p.key)}
            className={`flex-1 rounded-full py-2 text-sm font-medium transition-colors ${
              periodo === p.key
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {actual.productos.length === 0 && actual.cubiertos.length === 0 ? (
        <p className="text-sm text-slate-500">
          Todavía no hay suficiente plan generado para calcular tu mandado de este periodo.
        </p>
      ) : actual.productos.length === 0 ? (
        <>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center mb-4">
            <Check className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
            <p className="text-sm font-medium text-emerald-800">
              Ya tienes todo lo que necesitas para este periodo.
            </p>
          </div>
          <div className="space-y-2">
            {actual.cubiertos.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700">{p.nombre_generico}</p>
                  <p className="text-xs text-emerald-700">
                    Ya lo compraste · te alcanza hasta el {formatFecha(p.cubreHasta!)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm mb-4 overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-slate-100">
              <span className="text-sm text-slate-500">Costo total aproximado</span>
              <span className="text-lg font-semibold text-emerald-700">
                {moneda(actual.costoTotal)} MXN
              </span>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-3">
                <Store className="w-3.5 h-3.5" />
                Si compras el 100% en una sola tienda
              </div>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {TIENDAS.map((t) => (
                  <div
                    key={t}
                    className={`rounded-lg px-3 py-2 text-center ${
                      t === actual.resumenTiendas.mejorTiendaUnica.tienda
                        ? "bg-emerald-50 border border-emerald-200"
                        : "bg-slate-50 border border-slate-100"
                    }`}
                  >
                    <p className="text-[11px] text-slate-500">{t}</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {moneda(actual.resumenTiendas.totalPorTienda[t])}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Repartido para ahorrar más
              </div>
              <div className="space-y-1.5 mb-2">
                {TIENDAS.filter((t) => actual.resumenTiendas.optimizado.porTienda[t].porcentaje > 0).map(
                  (t) => (
                    <div key={t} className="flex items-center gap-2 text-xs">
                      <span className="w-28 text-slate-600 shrink-0">{t}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500"
                          style={{
                            width: `${actual.resumenTiendas.optimizado.porTienda[t].porcentaje}%`,
                          }}
                        />
                      </div>
                      <span className="w-10 text-right font-medium text-slate-700">
                        {actual.resumenTiendas.optimizado.porTienda[t].porcentaje}%
                      </span>
                    </div>
                  )
                )}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  Total repartido:{" "}
                  <span className="font-medium text-slate-700">
                    {moneda(actual.resumenTiendas.optimizado.total)}
                  </span>
                </span>
                {actual.resumenTiendas.ahorro > 0 && (
                  <span className="text-xs font-medium text-emerald-600">
                    Ahorras {moneda(actual.resumenTiendas.ahorro)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {ORDEN_CATEGORIA.filter((cat) => porCategoria.has(cat)).map((cat) => (
              <div key={cat}>
                <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                  {ETIQUETA_CATEGORIA[cat] ?? cat}
                </h2>
                <div className="space-y-2">
                  {porCategoria.get(cat)!.map((p) => {
                    const Icono = iconoIlustrativo(p.palabra_clave);
                    return (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 flex items-center gap-3 shadow-sm"
                      >
                        {recetaId && (
                          <button
                            type="button"
                            onClick={() => toggleSeleccion(p.palabra_clave)}
                            aria-label={
                              seleccionados.has(p.palabra_clave)
                                ? "Quitar del carrito"
                                : "Marcar como ya en el carrito"
                            }
                            className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition ${
                              seleccionados.has(p.palabra_clave)
                                ? "bg-emerald-600 border-emerald-600"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {seleccionados.has(p.palabra_clave) && (
                              <Check className="w-4 h-4 text-white" />
                            )}
                          </button>
                        )}
                        {p.imagen_url ? (
                          <button
                            onClick={() =>
                              setImagenAmpliada({ url: p.imagen_url!, nombre: p.nombre_generico })
                            }
                            className="shrink-0"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.imagen_url}
                              alt={p.nombre_generico}
                              className="w-14 h-14 object-cover rounded-lg border border-slate-200 bg-slate-50"
                            />
                          </button>
                        ) : (
                          <div
                            className={`w-14 h-14 rounded-lg border border-slate-200 flex items-center justify-center shrink-0 ${
                              COLOR_POR_CATEGORIA[p.categoria] ?? "bg-slate-50 text-slate-400"
                            }`}
                          >
                            <Icono className="w-6 h-6" strokeWidth={1.5} />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-slate-800">{p.nombre_generico}</p>
                          <p className="text-xs text-slate-500">
                            Necesitas {p.cantidadDisplay}
                            {p.estimadoPorPlatillo && (
                              <span className="text-slate-400"> · estimado</span>
                            )}
                          </p>
                          {p.paqueteDisplay ? (
                            <p className="text-xs text-emerald-700 font-medium flex items-center gap-1 mt-0.5">
                              <Package className="w-3 h-3" /> {p.paqueteDisplay}
                              {p.diasCobertura && (
                                <span className="text-slate-400 font-normal">
                                  · te alcanza ≈ {p.diasCobertura} días
                                </span>
                              )}
                            </p>
                          ) : (
                            <p className="text-xs text-slate-400">
                              {p.marca_sugerida} · {p.tienda_sugerida}
                            </p>
                          )}
                        </div>
                        <span className="text-sm font-medium text-slate-700 shrink-0">
                          {moneda(p.costoTotal)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {actual.cubiertos.length > 0 && (
            <div className="mt-6">
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                Ya tienes esto
              </h2>
              <div className="space-y-2">
                {actual.cubiertos.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 flex items-center gap-3"
                  >
                    <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700">{p.nombre_generico}</p>
                      <p className="text-xs text-emerald-700">
                        Ya lo compraste · te alcanza hasta el {formatFecha(p.cubreHasta!)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-slate-400 mt-6">
            Los costos y precios por tienda son aproximados (pueden variar por región y fecha).
            {hayEstimados &&
              " Las cantidades de ingredientes dentro de platillos combinados son un estimado, no una medida exacta."}
          </p>
        </>
      )}

      {recetaId && seleccionados.size > 0 && (
        <div className="fixed bottom-24 left-4 right-4 z-50 flex justify-center">
          <div className="bg-white border border-emerald-200 shadow-lg rounded-2xl px-4 py-3 flex items-center gap-3 w-full max-w-md">
            <span className="text-sm text-slate-700 flex-1">
              {seleccionados.size} producto{seleccionados.size === 1 ? "" : "s"} en el carrito
            </span>
            <button
              onClick={marcarSeleccionadosComoComprados}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-emerald-600 rounded-full px-4 py-2 hover:bg-emerald-700 transition disabled:opacity-50 shrink-0"
            >
              <Check className="w-4 h-4" />
              {isPending ? "Guardando…" : "Ya lo compré"}
            </button>
          </div>
        </div>
      )}

      {imagenAmpliada && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-6"
          onClick={() => setImagenAmpliada(null)}
        >
          <button
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white"
            onClick={() => setImagenAmpliada(null)}
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imagenAmpliada.url}
            alt={imagenAmpliada.nombre}
            className="max-w-full max-h-[80vh] rounded-xl bg-white object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
