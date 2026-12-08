"use client";
import { useState } from "react";

const WHATSAPP_NUMERO = "528117105018";

function linkWhatsapp(numeroReferencia: number): string {
  const texto = `Ya le compartí mi ubicación, mi número es ${numeroReferencia}`;
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}`;
}

export function UbicacionRapidaButton() {
  const [cargando, setCargando] = useState(false);
  const [mensajeError, setMensajeError] = useState("");
  const [numero, setNumero] = useState<number | null>(null);

  function fallar(mensaje: string) {
    setCargando(false);
    setMensajeError(mensaje);
  }

  async function guardar(pos: GeolocationPosition) {
    try {
      const res = await fetch("/api/ubicacion-rapida", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitud: pos.coords.latitude,
          longitud: pos.coords.longitude,
          precision_metros: pos.coords.accuracy,
        }),
      });
      if (res.status === 429) {
        fallar("Demasiados intentos. Espera un minuto y vuelve a tocar el botón.");
        return;
      }
      if (!res.ok) {
        fallar("No se pudo enviar tu ubicación. Vuelve a intentarlo.");
        return;
      }
      const data: { numero_referencia: number } = await res.json();
      setNumero(data.numero_referencia);
      window.location.assign(linkWhatsapp(data.numero_referencia));
    } catch {
      fallar("No se pudo enviar tu ubicación. Revisa tu internet y vuelve a intentarlo.");
    }
  }

  function compartirUbicacion() {
    setMensajeError("");
    if (!("geolocation" in navigator)) {
      fallar("Tu celular no permite compartir ubicación desde aquí. Abre este link en Chrome o Safari.");
      return;
    }
    setCargando(true);
    navigator.geolocation.getCurrentPosition(
      guardar,
      (error) => {
        fallar(
          error.code === error.PERMISSION_DENIED
            ? "No nos diste permiso para ver tu ubicación. Activa el permiso de ubicación para esta página en tu navegador y vuelve a tocar el botón."
            : "No pudimos obtener tu ubicación. Revisa que el GPS esté encendido y vuelve a intentarlo."
        );
      },
      { enableHighAccuracy: true, timeout: 15_000 }
    );
  }

  if (numero !== null) {
    return (
      <div className="w-full rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-4">
        <p className="text-lg font-bold text-emerald-700">¡Ubicación recibida!</p>
        <p className="text-sm text-gray-600">
          Tu número es <span className="font-bold text-gray-900">{numero}</span>. Mándanoslo por WhatsApp.
        </p>
        <a
          href={linkWhatsapp(numero)}
          className="block w-full rounded-2xl bg-emerald-600 py-4 text-base font-bold text-white shadow-md hover:brightness-105"
        >
          Abrir WhatsApp
        </a>
      </div>
    );
  }

  return (
    <div className="w-full space-y-3">
      <button
        type="button"
        onClick={compartirUbicacion}
        disabled={cargando}
        className="w-full rounded-2xl bg-emerald-600 px-4 py-6 text-xl font-bold text-white shadow-lg hover:brightness-105 transition disabled:opacity-70 disabled:cursor-wait"
      >
        {cargando ? "Obteniendo tu ubicación…" : "Toca para enviarnos tu ubicación"}
      </button>
      {mensajeError && (
        <p role="alert" className="text-sm text-red-600 text-center bg-red-50 border border-red-100 rounded-xl px-3 py-2">
          {mensajeError}
        </p>
      )}
    </div>
  );
}
