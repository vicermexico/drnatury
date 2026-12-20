"use client";

import { useState } from "react";
import { TerapeutaActions } from "./TerapeutaActions";
import type { AppointmentStatus } from "@/types";

// Botón pequeño "Gestionar" que, al picarle, despliega las acciones de
// cita (reagendar / confirmar / completada / no asistió / cancelar) justo
// debajo de esa cita en el historial. Se usa en los paneles de detalle de
// paciente (terapeuta y master) para que, al terminar una cita, se pueda
// dar de una vez la cita nueva sin salir a la agenda.
export function CitaAccionesToggle({
  appointmentId,
  currentStatus,
}: {
  appointmentId: string;
  currentStatus: AppointmentStatus;
}) {
  const [abierto, setAbierto] = useState(false);

  if (!["PENDIENTE", "CONFIRMADA"].includes(currentStatus)) return null;

  return (
    <div className="mt-2">
      {!abierto ? (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="text-xs font-medium text-blue-600 hover:text-blue-800"
        >
          Gestionar cita →
        </button>
      ) : (
        <div className="mt-2">
          <TerapeutaActions appointmentId={appointmentId} currentStatus={currentStatus} />
        </div>
      )}
    </div>
  );
}
