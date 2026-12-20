"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

interface Padecimiento {
  id: string;
  nombre: string;
}

interface Nutriente {
  id: string;
  nombre: string;
  tipo: string;
}

interface PacienteOpcion {
  id: string;
  name: string;
  phone: string | null;
  birth_date: string | null;
}

export function RecetaForm({
  padecimientos,
  nutrientes,
}: {
  padecimientos: Padecimiento[];
  nutrientes: Nutriente[];
}) {
  const router = useRouter();

  const [busqueda, setBusqueda] = useState("");
  const [opciones, setOpciones] = useState<PacienteOpcion[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [busquedaHecha, setBusquedaHecha] = useState(false);
  const [paciente, setPaciente] = useState<PacienteOpcion | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mostrarRegistro, setMostrarRegistro] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoTelefono, setNuevoTelefono] = useState("");
  const [registrando, setRegistrando] = useState(false);
  const [errorRegistro, setErrorRegistro] = useState<string | null>(null);

  const [estaturaCm, setEstaturaCm] = useState("");
  const [pesoKg, setPesoKg] = useState("");
  const [objetivoPeso, setObjetivoPeso] = useState<"bajar_peso" | "mantener" | "aumentar_masa">(
    "mantener"
  );
  const [nivelActividad, setNivelActividad] = useState<
    "sedentario" | "ligero" | "moderado" | "activo" | "muy_activo"
  >("sedentario");
  const [padecimientosSel, setPadecimientosSel] = useState<Set<string>>(new Set());
  const [padecimientoNuevo, setPadecimientoNuevo] = useState("");
  const [nutrientesSel, setNutrientesSel] = useState<Set<string>>(new Set());
  const [productosNecesarios, setProductosNecesarios] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exito, setExito] = useState<{ id: string } | null>(null);

  useEffect(() => {
    if (paciente) {
      setOpciones([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (busqueda.trim().length < 2) {
      setOpciones([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setBuscando(true);
      setBusquedaHecha(false);
      try {
        const res = await fetch(`/api/pacientes/buscar?q=${encodeURIComponent(busqueda.trim())}`);
        const data = await res.json();
        setOpciones(Array.isArray(data) ? data : []);
      } catch {
        setOpciones([]);
      } finally {
        setBuscando(false);
        setBusquedaHecha(true);
      }
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [busqueda, paciente]);

  function abrirRegistro() {
    setErrorRegistro(null);
    setNuevoNombre(busqueda.trim());
    setNuevoTelefono("");
    setMostrarRegistro(true);
  }

  async function onRegistrarPaciente() {
    setErrorRegistro(null);

    const nombre = nuevoNombre.trim();
    const telefono = nuevoTelefono.replace(/\D/g, "");
    if (!nombre) {
      setErrorRegistro("Escribe el nombre del paciente.");
      return;
    }
    if (telefono.length < 10) {
      setErrorRegistro("Ingresa un teléfono válido de 10 dígitos.");
      return;
    }

    setRegistrando(true);
    try {
      const res = await fetch("/api/patients/quick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nombre, phone: telefono }),
      });
      const data = await res.json();
      if (res.status === 409 && data?.profile) {
        // Ya existía un paciente con ese teléfono: lo seleccionamos directo.
        setPaciente(data.profile);
        setMostrarRegistro(false);
        setOpciones([]);
        return;
      }
      if (!res.ok) {
        setErrorRegistro(data?.message || "No se pudo registrar al paciente.");
        return;
      }
      setPaciente({ id: data.id, name: data.name, phone: data.phone, birth_date: null });
      setMostrarRegistro(false);
      setOpciones([]);
    } catch {
      setErrorRegistro("Error de conexión. Intenta de nuevo.");
    } finally {
      setRegistrando(false);
    }
  }

  function toggle(set: Set<string>, id: string, setter: (s: Set<string>) => void) {
    const copia = new Set(set);
    if (copia.has(id)) copia.delete(id);
    else copia.add(id);
    setter(copia);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!paciente) {
      setErrorMsg("Selecciona un paciente de la lista de búsqueda.");
      return;
    }
    if (padecimientosSel.size === 0 && nutrientesSel.size === 0 && !padecimientoNuevo.trim()) {
      setErrorMsg("Marca al menos un padecimiento o una deficiencia de nutriente.");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/recetas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: paciente.id,
          patient_name: paciente.name,
          patient_phone: paciente.phone ?? "",
          fecha_nacimiento: paciente.birth_date,
          estatura_cm: estaturaCm ? Number(estaturaCm) : null,
          peso_kg: pesoKg ? Number(pesoKg) : null,
          objetivo_peso: objetivoPeso,
          nivel_actividad: nivelActividad,
          padecimientos: padecimientos
            .filter((p) => padecimientosSel.has(p.id))
            .map((p) => ({ id: p.id, nombre: p.nombre })),
          padecimiento_nuevo_nombre: padecimientoNuevo.trim() || null,
          nutrientes: nutrientes
            .filter((n) => nutrientesSel.has(n.id))
            .map((n) => ({ id: n.id, nombre: n.nombre })),
          productos_necesarios: productosNecesarios || null,
          observaciones: observaciones || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.message || "No se pudo guardar la receta.");
        return;
      }
      setExito({ id: data.id });
    } catch {
      setErrorMsg("Error de conexión. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (exito) {
    return (
      <div className="rounded-lg border border-green-300 bg-green-50 p-4">
        <p className="font-medium text-green-800">
          ✅ Receta guardada. Se generó el plan de 30 días en el panel del paciente.
        </p>
        <button
          className="mt-3 text-sm underline text-green-700"
          onClick={() => router.refresh()}
        >
          Crear otra receta
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium mb-1">Paciente</label>
        {paciente ? (
          <div className="flex items-center justify-between rounded-md border p-2">
            <div>
              <p className="font-medium">{paciente.name}</p>
              <p className="text-xs text-gray-500">{paciente.phone}</p>
            </div>
            <button
              type="button"
              className="text-sm text-blue-600 underline"
              onClick={() => {
                setPaciente(null);
                setBusqueda("");
              }}
            >
              Cambiar
            </button>
          </div>
        ) : (
          <div className="relative">
            <input
              className="w-full rounded-md border p-2"
              placeholder="Busca por nombre o teléfono..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setMostrarRegistro(false);
              }}
            />
            {buscando && <p className="text-xs text-gray-400 mt-1">Buscando...</p>}
            {opciones.length > 0 && (
              <ul className="absolute z-10 w-full bg-white border rounded-md mt-1 max-h-56 overflow-auto shadow">
                {opciones.map((op) => (
                  <li key={op.id}>
                    <button
                      type="button"
                      className="w-full text-left p-2 hover:bg-gray-50"
                      onClick={() => {
                        setPaciente(op);
                        setOpciones([]);
                      }}
                    >
                      <span className="font-medium">{op.name}</span>{" "}
                      <span className="text-xs text-gray-500">{op.phone}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {!buscando &&
              busquedaHecha &&
              opciones.length === 0 &&
              busqueda.trim().length >= 2 &&
              !mostrarRegistro && (
                <div className="mt-2 rounded-md border border-dashed p-2">
                  <p className="text-xs text-gray-500">
                    No encontramos ningún paciente con &quot;{busqueda.trim()}&quot;.
                  </p>
                  <button
                    type="button"
                    className="mt-1 text-sm text-blue-600 underline"
                    onClick={abrirRegistro}
                  >
                    + Registrar paciente nuevo
                  </button>
                </div>
              )}

            {mostrarRegistro && (
              <div className="mt-2 rounded-md border p-3 space-y-2 bg-gray-50">
                <p className="text-sm font-medium">Registrar paciente nuevo</p>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Nombre completo</label>
                  <input
                    className="w-full rounded-md border p-2 text-sm"
                    value={nuevoNombre}
                    onChange={(e) => setNuevoNombre(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Teléfono (10 dígitos)</label>
                  <input
                    className="w-full rounded-md border p-2 text-sm"
                    placeholder="81XXXXXXXX"
                    value={nuevoTelefono}
                    onChange={(e) => setNuevoTelefono(e.target.value)}
                  />
                </div>
                {errorRegistro && <p className="text-xs text-red-600">{errorRegistro}</p>}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={registrando}
                    onClick={onRegistrarPaciente}
                    className="rounded-md bg-green-600 text-white text-sm px-3 py-1.5 disabled:opacity-60"
                  >
                    {registrando ? "Registrando..." : "Registrar y continuar"}
                  </button>
                  <button
                    type="button"
                    className="text-xs text-gray-500 underline"
                    onClick={() => setMostrarRegistro(false)}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Estatura (cm)</label>
          <input
            type="number"
            className="w-full rounded-md border p-2"
            value={estaturaCm}
            onChange={(e) => setEstaturaCm(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Peso (kg)</label>
          <input
            type="number"
            className="w-full rounded-md border p-2"
            value={pesoKg}
            onChange={(e) => setPesoKg(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Objetivo de peso</label>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { valor: "bajar_peso", etiqueta: "⬇️ Bajar de peso" },
              { valor: "mantener", etiqueta: "➡️ Mantener" },
              { valor: "aumentar_masa", etiqueta: "⬆️ Aumentar masa" },
            ] as const
          ).map((op) => (
            <button
              key={op.valor}
              type="button"
              onClick={() => setObjetivoPeso(op.valor)}
              className={`rounded-md border px-2 py-2 text-xs text-center ${
                objetivoPeso === op.valor
                  ? "bg-green-600 text-white border-green-600"
                  : "bg-white"
              }`}
            >
              {op.etiqueta}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-1">
          Ajusta las porciones y calorías de las comidas que se le asignen al paciente.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Nivel de actividad física</label>
        <select
          className="w-full rounded-md border p-2 text-sm"
          value={nivelActividad}
          onChange={(e) =>
            setNivelActividad(
              e.target.value as "sedentario" | "ligero" | "moderado" | "activo" | "muy_activo"
            )
          }
        >
          <option value="sedentario">Sedentario (poco o nada de ejercicio)</option>
          <option value="ligero">Ligero (ejercicio 1-3 días/semana)</option>
          <option value="moderado">Moderado (ejercicio 3-5 días/semana)</option>
          <option value="activo">Activo (ejercicio intenso 6-7 días/semana)</option>
          <option value="muy_activo">Muy activo (deporte o trabajo físico intenso)</option>
        </select>
        <p className="text-xs text-gray-400 mt-1">
          Se usa para calcular sus calorías diarias necesarias. Si marcas &quot;Sedentario&quot;,
          su receta le recomendará caminar 20-30 minutos al día.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Padecimientos</label>
        <div className="grid grid-cols-2 gap-2">
          {padecimientos.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={padecimientosSel.has(p.id)}
                onChange={() => toggle(padecimientosSel, p.id, setPadecimientosSel)}
              />
              {p.nombre}
            </label>
          ))}
        </div>
        <div className="mt-3">
          <label className="block text-xs text-gray-500 mb-1">
            ¿No ves el padecimiento del paciente en la lista? Escríbelo aquí (opcional)
          </label>
          <input
            className="w-full rounded-md border p-2 text-sm"
            placeholder="Ej: Migraña crónica"
            value={padecimientoNuevo}
            onChange={(e) => setPadecimientoNuevo(e.target.value)}
          />
          {padecimientoNuevo.trim() && (
            <p className="text-xs text-amber-600 mt-1">
              Se guardará como padecimiento nuevo y por ahora se le armará una dieta
              general y segura, mientras el master la revisa y la afina.
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Vitaminas / aminoácidos / coenzimas que le faltan
        </label>
        <div className="grid grid-cols-2 gap-2">
          {nutrientes.map((n) => (
            <label key={n.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={nutrientesSel.has(n.id)}
                onChange={() => toggle(nutrientesSel, n.id, setNutrientesSel)}
              />
              {n.nombre}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Productos adicionales que necesita comprar (opcional)
        </label>
        <textarea
          className="w-full rounded-md border p-2"
          rows={2}
          value={productosNecesarios}
          onChange={(e) => setProductosNecesarios(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Observaciones (opcional)</label>
        <textarea
          className="w-full rounded-md border p-2"
          rows={2}
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
        />
      </div>

      {errorMsg && <p className="text-sm text-red-600">{errorMsg}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-md bg-green-600 text-white py-2 font-medium disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar y generar dieta de 30 días"}
      </button>
    </form>
  );
}
