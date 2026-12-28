"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

interface BotUI {
  id: string;
  nombre: string;
}

// Bots por servicio de un cliente (ej. "Consultas", "Pomada"). Por
// ahora solo da de alta/renombra -- la configuracion de cada bot
// (perfil, bienvenida, mensajes automaticos, ubicaciones, correcciones,
// recordatorios) se agrega en una siguiente etapa, cuando ya este
// definida cada pantalla.
export function BotsManager({ clienteId, clienteNombre }: { clienteId: string; clienteNombre: string }) {
  const [bots, setBots] = useState<BotUI[]>([]);
  const [cargando, setCargando] = useState(true);
  const [creando, setCreando] = useState(false);
  const [nombreNuevo, setNombreNuevo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [borrador, setBorrador] = useState("");

  async function cargar() {
    setCargando(true);
    try {
      const res = await fetch(`/api/master/whatsapp-api/bots?clienteId=${clienteId}`);
      const data = await res.json().catch(() => null);
      setBots(data?.bots ?? []);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clienteId]);

  async function crearBot() {
    const nombre = nombreNuevo.trim();
    if (!nombre || guardando) return;
    setGuardando(true);
    try {
      const res = await fetch("/api/master/whatsapp-api/bots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clienteId, nombre }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.bot) {
        setBots((prev) => [...prev, data.bot].sort((a, b) => a.nombre.localeCompare(b.nombre)));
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
      const res = await fetch("/api/master/whatsapp-api/bots", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, nombre }),
      });
      if (res.ok) {
        setBots((prev) => prev.map((b) => (b.id === id ? { ...b, nombre } : b)));
        setEditandoId(null);
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/master/whatsapp-api" className="text-sm text-blue-600 hover:underline">
          ← Cambiar de cliente
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-1">{clienteNombre}</h1>
        <p className="text-sm text-gray-500 mt-1">
          Bots por servicio de este cliente. Da de alta uno por cada número/servicio que vaya a atender.
        </p>
      </div>

      {cargando ? (
        <p className="text-sm text-gray-400">Cargando...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {bots.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm hover:border-emerald-300 hover:bg-emerald-50/40 transition"
            >
              {editandoId === b.id ? (
                <div className="space-y-2">
                  <input
                    value={borrador}
                    onChange={(e) => setBorrador(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => guardarNombre(b.id)}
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
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-base font-semibold text-gray-900 truncate">{b.nombre}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Próximamente: configuración ›</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditandoId(b.id);
                      setBorrador(b.nombre);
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
                placeholder="Nombre del bot (ej. Consultas)"
                className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm bg-white"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={crearBot}
                  disabled={guardando}
                  className="text-xs font-semibold text-white bg-emerald-600 rounded-md px-3 py-1.5 disabled:opacity-60"
                >
                  Crear bot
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
              <span className="text-lg">＋</span> Dar de alta un bot
            </button>
          )}
        </div>
      )}
    </div>
  );
}
