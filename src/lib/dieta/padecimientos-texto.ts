// Agrupa los padecimientos de una receta en "Prioridad" (lo que el
// escáner marcó como "Acerca de lo oculto / problemas probablemente") y
// "Tendencia" (lo que marcó como "Acerca de los problemas de salud /
// tendencias"), para que el paciente vea separado qué tan urgente es cada
// cosa en vez de una sola lista plana.
//
// Recetas viejas no tienen "grupo" guardado (se creaban antes de que
// existiera esta separación) -- para esas se regresa el texto plano de
// siempre, sin inventar una prioridad que nunca se clasificó.

export interface PadecimientoConGrupo {
  nombre: string;
  grupo?: "prioridad" | "tendencia" | null;
}

export interface PadecimientosAgrupados {
  // Cuando ninguna entrada trae "grupo" (receta vieja): todos los nombres
  // juntos, para mostrarlos como antes.
  plano: string[];
  // Cuando al menos una entrada trae "grupo": separado en las dos listas.
  // Los que no traen grupo (ej. "otro padecimiento" que la terapeuta
  // escribió a mano) se cuentan como tendencia.
  prioridad: string[];
  tendencia: string[];
  tieneGrupos: boolean;
}

export function agruparPadecimientos(
  padecimientos: PadecimientoConGrupo[] | null | undefined
): PadecimientosAgrupados {
  const lista = Array.isArray(padecimientos) ? padecimientos : [];
  const tieneGrupos = lista.some((p) => p.grupo === "prioridad" || p.grupo === "tendencia");

  const prioridad: string[] = [];
  const tendencia: string[] = [];
  for (const p of lista) {
    if (p.grupo === "prioridad") prioridad.push(p.nombre);
    else tendencia.push(p.nombre);
  }

  return {
    plano: lista.map((p) => p.nombre),
    prioridad,
    tendencia,
    tieneGrupos,
  };
}
