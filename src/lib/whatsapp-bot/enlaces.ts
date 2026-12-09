// Manejo de los links que manda el bot, segun donde se vayan a usar: en
// el chat escrito se pueden tocar; en la llamada no se leen en voz alta.
// Sin "server-only": lo usa el chat en el navegador.

// Un link no incluye el signo de puntuacion con el que termina la frase.
const ENLACE_REGEX = /(https?:\/\/[^\s]*[^\s.,;:!?)\]"'])/g;
const MAPA_REGEX = /https?:\/\/(?:www\.google\.com\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps)/i;

// Parte un texto en pedazos normales y links, en el orden en que vienen.
export function separarEnlaces(texto: string): { texto: string; esEnlace: boolean }[] {
  // split con un grupo de captura deja los links en las posiciones impares.
  return texto
    .split(ENLACE_REGEX)
    .map((parte, i) => ({ texto: parte, esEnlace: i % 2 === 1 }))
    .filter((parte) => parte.texto !== "");
}

// Lo que se dice en la llamada. Los parrafos con un link de mapa (nombre,
// direccion y link) se cambian por un solo aviso de que ya estan en el
// chat; el resto de la respuesta (ej. la pregunta pendiente de la cita)
// se conserva. Cualquier otro link se omite.
export function textoSinEnlacesParaVoz(texto: string): string {
  const parrafos = texto.split(/\n\s*\n/);
  const cuantosMapas = parrafos.filter((p) => MAPA_REGEX.test(p)).length;
  const aviso =
    cuantosMapas === 1
      ? "Ya te mandé la ubicación a tu chat, cierra la llamada y la verás ahí."
      : "Ya te mandé las ubicaciones a tu chat, cierra la llamada y las verás ahí.";

  let yaSeAviso = false;
  return parrafos
    .map((parrafo) => {
      if (!MAPA_REGEX.test(parrafo)) return parrafo.replace(ENLACE_REGEX, "");
      if (yaSeAviso) return "";
      yaSeAviso = true;
      return aviso;
    })
    .filter((parrafo) => parrafo.trim() !== "")
    .join("\n\n");
}
