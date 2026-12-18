"use client";
import { useState, useTransition } from "react";

interface PadecimientoPendiente {
  id: string;
  nombre: string;
  created_at: string;
}

export function PendientesRevision({
  initialPendientes,
}: {
  initialPendientes: PadecimientoPendiente[];
}) {
  const [pendientes, setPendientes] = useState(initialPendientes);
  const [isPending, startTransition] = useTransition();

  function marcarRevisado(id: string) {
    startTransition(async () => {
      const res = await fetch(`/api/padecimientos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendiente_revision: false }),
      });
      if (res.ok) {
        setPendientes((prev) => prev.filter((p) => p.id !== id));
      }
    });
  }

  if (pendientes.length === 0) return null;

  return (
    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
      <div>
        <p className="text-sm font-semibold text-amber-900">
          ⚠️ Padecimientos nuevos escritos por terapeutas (pendientes de revisar)
        </p>
        <p className="text-xs text-amber-700 mt-1">
          Mientras no los revises, a esos pacientes se les arma una dieta general y
          segura (los alimentos básicos de "En General"). Investígalos y ábreles aquí
          mismo abajo su propia ficha con alimentos específicos cuando tengas tiempo.
        </p>
      </div>
      <div className="space-y-2">
        {pendientes.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between rounded-xl bg-white border border-amber-200 px-4 py-2.5"
          >
            <div>
              <p className="text-sm font-medium text-gray-900">{p.nombre}</p>
              <p className="text-xs text-gray-400">
                Agregado el {new Date(p.created_at).toLocaleDateString("es-MX")}
              </p>
            </div>
            <button
              onClick={() => marcarRevisado(p.id)}
              disabled={isPending}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition disabled:opacity-50"
            >
              Ya lo revisé
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
