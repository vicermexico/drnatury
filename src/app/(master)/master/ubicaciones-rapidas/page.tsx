import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatMexicoDate, formatTime } from "@/lib/utils/dates";

// Busqueda de las ubicaciones que la gente manda desde /ubicacion, por el
// numero que escriben en WhatsApp. Lee con la sesion del usuario para que
// tambien aplique el RLS de la tabla (solo MASTER).

async function buscar(numero: number) {
  const supabase = await createClient();
  return supabase
    .from("whatsapp_ubicaciones_rapidas")
    .select("numero_referencia, latitud, longitud, precision_metros, creado_en")
    .eq("numero_referencia", numero)
    .maybeSingle();
}

export default async function UbicacionesRapidasPage({
  searchParams,
}: {
  searchParams: Promise<{ numero?: string }>;
}) {
  await requireRole("MASTER");

  const { numero: parametro } = await searchParams;
  const texto = (parametro ?? "").trim();
  const esValido = /^\d{1,9}$/.test(texto);
  const resultado = esValido ? await buscar(Number(texto)) : null;
  const ubicacion = resultado?.data;
  const fecha = ubicacion ? new Date(ubicacion.creado_en) : null;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Ubicaciones rápidas</h1>
        <p className="text-sm text-gray-500 mt-1">
          Escribe el número que te mandaron por WhatsApp para ver su ubicación.
        </p>
      </div>

      <form method="get" className="flex gap-2">
        <input
          type="text"
          name="numero"
          inputMode="numeric"
          defaultValue={texto}
          placeholder="Ej. 101"
          aria-label="Número de referencia"
          required
          className="flex-1 min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
        />
        <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Buscar
        </button>
      </form>

      {texto && !esValido && <p className="text-sm text-red-600">Escribe solo el número.</p>}
      {resultado?.error && <p className="text-sm text-red-600">No se pudo hacer la búsqueda. Inténtalo de nuevo.</p>}
      {resultado && !resultado.error && !ubicacion && (
        <p className="text-sm text-gray-600">No hay ninguna ubicación con el número {texto}.</p>
      )}

      {ubicacion && fecha && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
          <p className="text-lg font-bold text-gray-900">Número {ubicacion.numero_referencia}</p>
          <p className="text-sm text-gray-600">
            Enviada el {formatMexicoDate(fecha)} a las {formatTime(fecha)}
          </p>
          {ubicacion.precision_metros != null && (
            <p className="text-sm text-gray-500">
              Precisión aproximada: {Math.round(ubicacion.precision_metros)} metros
            </p>
          )}
          <a
            href={`https://www.google.com/maps?q=${ubicacion.latitud},${ubicacion.longitud}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Ver en Google Maps
          </a>
        </div>
      )}
    </div>
  );
}
