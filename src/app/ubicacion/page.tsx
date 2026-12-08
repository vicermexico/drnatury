import type { Metadata } from "next";
import Image from "next/image";
import { UbicacionRapidaButton } from "./UbicacionRapidaButton";

// Pagina publica (sin login) para mandar por WhatsApp a quien nos va a
// compartir su ubicacion. Es distinta de /ubicacion/[id], que es la de
// las citas a domicilio ya agendadas.

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.drnatury.com";
const DESCRIPCION = "Toca para enviarnos tu ubicación";

export const metadata: Metadata = {
  title: "DrNatury",
  description: DESCRIPCION,
  openGraph: {
    title: "DrNatury",
    description: DESCRIPCION,
    url: new URL("/ubicacion", BASE_URL).toString(),
    type: "website",
    images: [new URL("/drnatury-og-ubicacion.png", BASE_URL).toString()],
  },
};

export default function UbicacionRapidaPage() {
  return (
    <main className="min-h-[100dvh] bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center p-4">
      <div className="max-w-sm w-full flex flex-col items-center gap-8">
        <Image
          src="/drnatury-logo-circulo.png"
          alt="DrNatury"
          width={160}
          height={160}
          priority
        />
        <UbicacionRapidaButton />
        <p className="text-xs text-gray-400 text-center">
          Tu ubicación solo se usa para poder llegar contigo o atenderte.
        </p>
      </div>
    </main>
  );
}
