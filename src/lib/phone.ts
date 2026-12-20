import "server-only";

/**
 * Normaliza cualquier variante de un teléfono mexicano a su forma
 * canónica: 10 dígitos, sin lada de país.
 *
 * Esto existe porque había dos puntos de entrada guardando el teléfono
 * en formatos distintos (uno con "52" al frente, otro sin él), lo que
 * provocaba que un mismo paciente quedara registrado dos veces con dos
 * cuentas distintas — y que el login, al buscar coincidencia exacta,
 * pudiera entrar a la cuenta equivocada (la que no tenía su receta).
 *
 * A partir de ahora TODO lo que guarda o busca un teléfono debe pasar
 * por aquí antes, para que solo pueda existir una forma por número.
 */
export function normalizePhoneMX(raw: string): string {
  const digits = raw.replace(/\D/g, "");

  // "52" + 10 dígitos (formato que manda el selector de país +52 del login)
  if (digits.length === 12 && digits.startsWith("52")) {
    return digits.slice(2);
  }
  // Variante antigua de WhatsApp: "521" + 10 dígitos
  if (digits.length === 13 && digits.startsWith("521")) {
    return digits.slice(3);
  }

  // Ya viene en 10 dígitos, o es un número de otro país: se deja tal cual
  // (el resto del sistema solo opera con celulares de México, pero no
  // truncamos de más para no romper registros existentes de otros países).
  return digits;
}
