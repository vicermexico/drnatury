"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface ClienteUI {
  id: string;
  nombre: string;
}

// Pantalla de entrada al "Asistente WhatsApp" por API: aqui se da de
// alta cada NEGOCIO/cliente (no solo DrNatury -- este es el sistema
// pensado para varios negocios distintos, cada uno con su propio
// numero de WhatsApp API). Entrando a un cliente se ve la lista de sus
// bots por servicio (ver /master/whatsapp-api/[clienteId]).
export function ClientesManager() {
  const router = useRouter();
  const [clientes, setClientes] = useState<ClienteUI[]>([]);
  const [cargando, setCargando] = useState(true);
  const [creando, setCreando] = useState(false);
  const [nombreNuevo, setNombreNuevo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [borrador, setBorrador] = useState("");

  async function cargar() {
    setCargando(true);
    try {
      const res = await fetch("/api/master/whatsapp-api/clientes");
      const data = await res.json().catch(() => null);
      setClientes(data?.clientes ?? []);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function crearCliente() {
    const nombre = nombreNuevo.trim();
    if (!nombre || guardando) return;
    setGuardando(true);
    try {
      const res = await fetch("/api/master/whatsapp-api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.cliente) {
        setClientes((prev) => [...prev, data.cliente].sort((a, b) => a.nombre.localeCompare(b.nombre)));
        setNombreNuevo("");
        setCreando(false);
      }
    } finally {
      setGuardando(false);
    }
  }

  async function guardarNombre(id: string) {
    const nombre = borrador.trim();
    if (!nombre || guardando) return;
    setGuardando(true);
    try {
      const res = await fetch("/api/master/whatsapp-api/clientes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, nombre }),
      });
      if (res.ok) {
        setClientes((prev) => prev.map((c) => (c.id === id ? { ...c, nombre } : c)));
        setEditandoId(null);
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Asistente WhatsApp</h1>
        <p className="text-sm text-gray-500 mt-1">
          Elige con cuál cliente (negocio) quieres trabajar, o da de alta uno nuevo. Cada cliente tiene su
          propio número de WhatsApp y sus propios bots por servicio.
        </p>
      </div>

      {cargando ? (
        <p className="text-sm text-gray-400">Cargando...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {clientes.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm hover:border-emerald-300 hover:bg-emerald-50/40 transition"
            >
              {editandoId === c.id ? (
                <div className="space-y-2">
                  <input
                    value={borrador}
                    onChange={(e) => setBorrador(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => guardarNombre(c.id)}
                      disabled={guardando}
                      className="text-xs font-semibold text-white bg-emerald-600 rounded-md px-3 py-1.5 disabled:opacity-60"
                    >
                      Guardar
                    </button>
                    <button onClick={() => setEditandoId(null)} className="text-xs text-gray-500 px-2 py-1.5">
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => router.push(`/master/whatsapp-api/${c.id}`)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <p className="text-base font-semibold text-gray-900 truncate">{c.nombre}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Entrar ›</p>
                  </button>
                  <button
                    onClick={() => {
                      setEditandoId(c.id);
                      setBorrador(c.nombre);
                    }}
                    title="Cambiar nombre"
                    className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xs shrink-0"
                  >
                    ✏️
                  </button>
                </div>
              )}
            </div>
          ))}

          {creando ? (
            <div className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/40 p-5 space-y-2">
              <input
                value={nombreNuevo}
                onChange={(e) => setNombreNuevo(e.target.value)}
                placeholder="Nombre del cliente (ej. DrNatury)"
                className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm bg-white"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={crearCliente}
                  disabled={guardando}
                  className="text-xs font-semibold text-white bg-emerald-600 rounded-md px-3 py-1.5 disabled:opacity-60"
                >
                  Crear cliente
                </button>
                <button onClick={() => setCreando(false)} className="text-xs text-gray-500 px-2 py-1.5">
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setCreando(true)}
              className="rounded-2xl border border-dashed border-gray-300 p-5 text-sm text-gray-500 hover:border-emerald-300 hover:text-emerald-700 hover:bg-emerald-50/40 transition flex items-center justify-center gap-2"
            >
              <span className="text-lg">＋</span> Dar de alta un cliente
            </button>
          )}
        </div>
      )}
    </div>
  );
}
