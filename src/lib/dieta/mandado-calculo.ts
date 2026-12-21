// Logica de calculo de "Mi mandado": a partir del texto real de ingredientes
// de cada comida del plan de un paciente (ej. "120g de pechuga de pollo sin
// piel, 1 1/2 tazas de ensalada verde, 1 taza de nopal"), calcula cuanto
// necesita comprar de cada producto en un rango de dias, en gramos y en
// unidades practicas (piezas, vasos, tazas, etc.), su costo aproximado, y
// como repartir la compra entre tiendas para ahorrar.
//
// El texto de cada platillo ya trae la cantidad real que receto la
// terapeuta (via el catalogo de recetas), asi que la leemos directamente en
// vez de inventar un reparto proporcional. Cuando la cantidad viene en
// gramos/ml/litros la tomamos como exacta; cuando viene en tazas,
// cucharadas, piezas, etc. la convertimos con equivalencias caseras
// estandar y la marcamos como aproximada.

export const TIENDAS = ["Bodega Aurrera", "Walmart", "Soriana", "HEB"] as const;
export type Tienda = (typeof TIENDAS)[number];

// Diferencias tipicas de precio entre cadenas en Mexico, por categoria de
// producto (estimado, no precios verificados en vivo tienda por tienda).
// Ninguna tienda es la mas barata en todo: Bodega Aurrera suele ganar en
// abarrotes/semillas, Soriana en lacteos y frescos, HEB en carnes/pescado,
// Walmart es el precio de referencia. Esto es lo que permite que un
// "mandado repartido" tenga sentido en vez de comprar siempre en un solo
// lugar. Se usa solo como respaldo si el producto no trae precios_tienda ya
// calculados en la base de datos.
const MULTIPLICADOR_TIENDA_POR_CATEGORIA: Record<string, Record<Tienda, number>> = {
  proteina: { "Bodega Aurrera": 0.95, Walmart: 1.0, Soriana: 1.02, HEB: 0.9 },
  lacteo: { "Bodega Aurrera": 0.92, Walmart: 1.0, Soriana: 0.9, HEB: 1.08 },
  carbohidrato: { "Bodega Aurrera": 0.85, Walmart: 1.0, Soriana: 1.05, HEB: 1.12 },
  fruta: { "Bodega Aurrera": 1.0, Walmart: 1.0, Soriana: 0.93, HEB: 1.05 },
  verdura: { "Bodega Aurrera": 1.0, Walmart: 1.0, Soriana: 0.9, HEB: 1.05 },
  grasa: { "Bodega Aurrera": 0.88, Walmart: 1.0, Soriana: 1.05, HEB: 1.1 },
  bebida: { "Bodega Aurrera": 0.9, Walmart: 1.0, Soriana: 1.03, HEB: 1.08 },
  otro: { "Bodega Aurrera": 0.9, Walmart: 1.0, Soriana: 1.02, HEB: 1.05 },
};

export interface PresentacionCompra {
  gramos: number;
  precio: number;
  nombre: string;
}

export interface ProductoCompraCatalogo {
  id: string;
  palabra_clave: string;
  nombre_generico: string;
  marca_sugerida: string;
  tienda_sugerida: string;
  presentacion: string | null;
  costo_estimado_mxn: number;
  categoria: string;
  imagen_url: string | null;
  gramos_por_presentacion: number | null;
  gramos_por_pieza: number | null;
  nombre_pieza: string | null;
  precios_tienda: Record<string, number> | null;
  // true = se vende en paquetes de tamaño fijo (hay que comprar el
  // paquete completo, ej. queso, yogurt, latas). false (default para
  // catalogo viejo sin este campo) = se vende suelto/por peso (fruta,
  // verdura, carne de mostrador) y se sigue calculando por gramos exactos.
  es_empacado?: boolean;
  // Tamaños de paquete reales disponibles (de soriana.com). Si es null o
  // vacio, se usa gramos_por_presentacion/costo_estimado_mxn como unica
  // presentacion.
  presentaciones?: PresentacionCompra[] | null;
}

interface PaqueteElegido {
  costoTotal: number;
  gramosComprados: number;
  etiqueta: string;
}

// Dado cuanto se necesita (en gramos) y las presentaciones reales
// disponibles, elige cuantos paquetes completos comprar -- nunca una
// fraccion de paquete, porque en la tienda no se puede comprar eso. Prueba
// cada tamaño por separado (comprando N de ese mismo tamaño, redondeado
// hacia arriba) y se queda con la combinacion mas barata.
function elegirPaquete(gramosNecesarios: number, producto: ProductoCompraCatalogo): PaqueteElegido {
  const opciones: PresentacionCompra[] =
    producto.presentaciones && producto.presentaciones.length > 0
      ? producto.presentaciones
      : [
          {
            gramos: producto.gramos_por_presentacion ?? 1000,
            precio: producto.costo_estimado_mxn,
            nombre: producto.presentacion ?? producto.nombre_generico,
          },
        ];

  let mejor: PaqueteElegido | null = null;
  for (const opt of opciones) {
    if (!opt.gramos || opt.gramos <= 0) continue;
    const cantidad = Math.max(1, Math.ceil(gramosNecesarios / opt.gramos));
    const costoTotal = redondear(cantidad * opt.precio);
    const gramosComprados = cantidad * opt.gramos;
    const etiqueta = cantidad > 1 ? `${cantidad} × ${opt.nombre}` : opt.nombre;
    if (!mejor || costoTotal < mejor.costoTotal) {
      mejor = { costoTotal, gramosComprados, etiqueta };
    }
  }
  // No deberia pasar (siempre hay al menos la presentacion de respaldo),
  // pero por si acaso no truena si el catalogo viene mal cargado.
  return (
    mejor ?? {
      costoTotal: producto.costo_estimado_mxn,
      gramosComprados: producto.gramos_por_presentacion ?? gramosNecesarios,
      etiqueta: producto.nombre_generico,
    }
  );
}

export interface ComidaParaMandado {
  fecha: string;
  porcion_gramos: number | null;
  ingredientes_texto: string | null;
  es_platillo: boolean;
  // Marca e imagen del producto que realmente se le asigno a esta comida en
  // el plan (ya elegido considerando los padecimientos del paciente, ver
  // generar-plan.ts). Solo viene poblado quando la comida es un alimento
  // individual (no un platillo compuesto), que es el caso en el que
  // corresponde 1 a 1 con un ingrediente del catalogo de mandado.
  producto_marca?: string | null;
  producto_imagen_url?: string | null;
}

export interface ProductoMandadoCalculado extends ProductoCompraCatalogo {
  totalGramos: number;
  cantidadDisplay: string;
  costoTotal: number;
  costoPorTienda: Record<string, number>;
  estimadoPorPlatillo: boolean;
  // Solo para productos empacados: que paquete(s) comprar (ej. "1 ×
  // Queso Panela Lala 400 g") y para cuantos dias le alcanza esa compra
  // dentro de ESTA ventana (semana/quincena/mes que se esta mostrando).
  paqueteDisplay: string | null;
  diasCobertura: number | null;
  // Se llena despues de calcularMandado, al cruzar con compras_mandado:
  // si el paciente ya marco "ya lo compré" y la cobertura sigue vigente,
  // este producto se mueve a MandadoCalculado.cubiertos en vez de
  // aparecer en la lista de pendientes por comprar.
  yaComprado?: boolean;
  cubreHasta?: string | null;
}

export interface ResumenTiendas {
  totalPorTienda: Record<string, number>;
  optimizado: {
    total: number;
    porTienda: Record<string, { monto: number; porcentaje: number }>;
  };
  mejorTiendaUnica: { tienda: string; total: number };
  ahorro: number;
}

export interface MandadoCalculado {
  productos: ProductoMandadoCalculado[];
  costoTotal: number;
  resumenTiendas: ResumenTiendas;
  // Productos que el paciente/terapeuta ya marcaron "ya lo compré" y cuya
  // cobertura todavía alcanza para esta ventana -- no cuentan en
  // costoTotal/resumenTiendas, se muestran aparte como "ya tienes esto".
  cubiertos: ProductoMandadoCalculado[];
}

// Compra vigente de un producto (palabra_clave -> hasta cuando alcanza),
// tal como se guarda en la tabla compras_mandado al picarle "ya lo
// compré". Se le pasa a calcularMandado para que no vuelva a pedir algo
// que ya esta cubierto.
export type ComprasVigentes = Map<string, { cubreHasta: string }>;

function redondear(n: number) {
  return Math.round(n * 100) / 100;
}

// Quita acentos para comparar texto sin que importe la ortografia exacta.
// Hace falta porque en español el acento a veces desaparece al pluralizar
// (ej. "limón" -> "limones", "jamón" -> "jamones") y sin esto esas clausulas
// no hacian match con la palabra_clave del catalogo y el ingrediente
// desaparecia del mandado sin avisar.
function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Algunos plurales en español no contienen la forma singular como substring
// (no es solo un acento que desaparece), por ejemplo "nuez" -> "nueces"
// (la z cambia a c) o "ciruela pasa" -> "ciruelas pasas" (se pluralizan las
// dos palabras y se rompe el espacio entre ellas). Para esos casos puntuales
// se registra aquí la forma plural real para que tambien se busque en el
// texto de la receta y el ingrediente no desaparezca del mandado.
const PLURALES_IRREGULARES: Record<string, string> = {
  "nuez de brasil": "nueces de brasil",
  "ciruela pasa": "ciruelas pasas",
};

function textoACantidad(texto: string): number | null {
  const t = texto.trim().toLowerCase();
  if (t === "media" || t === "medio") return 0.5;
  if (/^un\s+cuarto/.test(t)) return 0.25;
  const mixto = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixto) return Number(mixto[1]) + Number(mixto[2]) / Number(mixto[3]);
  const fraccion = t.match(/^(\d+)\/(\d+)$/);
  if (fraccion) return Number(fraccion[1]) / Number(fraccion[2]);
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
}

// Patron de "CANTIDAD UNIDAD" al inicio de una clausula, ej. "120g", "1 1/2
// tazas", "media taza", "un cuarto de", "4". El orden de las unidades en la
// alternancia importa: las mas largas van primero para que no las corte una
// mas corta que es su prefijo (ej. "gramos" antes que "g").
const PATRON_CANTIDAD =
  /^\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|media|medio|un\s+cuarto(?:\s+de)?)\s*(kilogramos?|kilos?|kg|mililitros?|ml|gramos?|gr|g|litros?|lts?|l|tazas?|cucharaditas?|cdtas?|cucharadas?|cdas?|latas?|piezas?|claras?|rebanadas?|vasos?|envases?|porciones?|pencas?|botellas?|cajas?|filetes?)?\b/i;

function gramosPorUnidad(
  unidad: string | undefined,
  cantidad: number,
  producto: ProductoCompraCatalogo
): { gramos: number; exacto: boolean } | null {
  if (!unidad) {
    if (producto.gramos_por_pieza) {
      return { gramos: cantidad * producto.gramos_por_pieza, exacto: false };
    }
    return null;
  }
  const u = unidad.toLowerCase();
  if (/^(kilogramos?|kilos?|kg)$/.test(u)) return { gramos: cantidad * 1000, exacto: true };
  if (/^(gramos?|gr|g)$/.test(u)) return { gramos: cantidad, exacto: true };
  if (/^(mililitros?|ml)$/.test(u)) return { gramos: cantidad, exacto: true };
  if (/^(litros?|lts?|l)$/.test(u)) return { gramos: cantidad * 1000, exacto: true };
  if (/^tazas?$/.test(u)) {
    const gramosTaza = producto.categoria === "lacteo" ? 245 : producto.categoria === "carbohidrato" ? 190 : 150;
    return { gramos: cantidad * gramosTaza, exacto: false };
  }
  if (/^(cucharaditas?|cdtas?)$/.test(u)) return { gramos: cantidad * 5, exacto: false };
  if (/^(cucharadas?|cdas?)$/.test(u)) return { gramos: cantidad * 15, exacto: false };
  if (/^(latas?|piezas?|claras?|rebanadas?|vasos?|envases?|porciones?|pencas?|botellas?|cajas?|filetes?)$/.test(u)) {
    return { gramos: cantidad * (producto.gramos_por_pieza ?? 100), exacto: false };
  }
  return null;
}

function analizarClausula(
  clausula: string,
  catalogo: ProductoCompraCatalogo[]
): { productos: ProductoCompraCatalogo[]; gramos: number; exacto: boolean } | null {
  const texto = normalizar(clausula.toLowerCase());
  const coincidencias = catalogo.filter((p) => {
    const clave = p.palabra_clave.toLowerCase();
    if (texto.includes(normalizar(clave))) return true;
    const plural = PLURALES_IRREGULARES[clave];
    return plural ? texto.includes(normalizar(plural)) : false;
  });
  if (coincidencias.length === 0) return null;

  const m = clausula.trim().match(PATRON_CANTIDAD);
  if (!m) return null;
  const cantidad = textoACantidad(m[1]);
  if (cantidad === null || cantidad <= 0) return null;

  // Si varias palabras clave coinciden en la misma clausula (raro), se
  // reparte la cantidad en partes iguales entre ellas.
  const resultado = gramosPorUnidad(m[2], cantidad, coincidencias[0]);
  if (!resultado) return null;

  return { productos: coincidencias, gramos: resultado.gramos, exacto: resultado.exacto };
}

export function calcularMandado(
  comidas: ComidaParaMandado[],
  catalogo: ProductoCompraCatalogo[],
  // Cuantos dias abarca esta ventana (7 = semana, 15 = quincena, 30 =
  // mes). Se usa solo para productos empacados, para calcular "te
  // alcanza para X días" a partir de cuanto se compró vs. cuanto se
  // consume por día en esta dieta. Por compatibilidad con llamadas
  // viejas, si no se manda se asume 30 (mes completo).
  diasVentana: number = 30,
  comprasVigentes?: ComprasVigentes
): MandadoCalculado {
  const totalesGramos = new Map<string, number>();
  const algunaAproximada = new Map<string, boolean>();
  // Marca/foto real que trae el plan de este paciente para cada ingrediente
  // (ya elegida considerando sus padecimientos), para mostrar esa en vez de
  // la generica del catalogo cuando este disponible.
  const marcaRealPorPalabraClave = new Map<string, { marca: string; imagen: string | null }>();

  for (const comida of comidas) {
    if (!comida.ingredientes_texto) continue;
    const clausulas = comida.ingredientes_texto.split(",");
    for (const clausula of clausulas) {
      const resultado = analizarClausula(clausula, catalogo);
      if (!resultado) continue;
      const porItem = resultado.gramos / resultado.productos.length;
      for (const p of resultado.productos) {
        totalesGramos.set(p.palabra_clave, (totalesGramos.get(p.palabra_clave) ?? 0) + porItem);
        if (!resultado.exacto) algunaAproximada.set(p.palabra_clave, true);
        if (!comida.es_platillo && comida.producto_marca && !marcaRealPorPalabraClave.has(p.palabra_clave)) {
          marcaRealPorPalabraClave.set(p.palabra_clave, {
            marca: comida.producto_marca,
            imagen: comida.producto_imagen_url ?? null,
          });
        }
      }
    }
  }

  const productos: ProductoMandadoCalculado[] = [];
  const cubiertos: ProductoMandadoCalculado[] = [];

  for (const p of catalogo) {
    const totalGramos = totalesGramos.get(p.palabra_clave);
    if (!totalGramos || totalGramos <= 0) continue;

    let costoTotal: number;
    const costoPorTienda: Record<string, number> = {};
    let cantidadDisplay: string;
    let paqueteDisplay: string | null = null;
    let diasCobertura: number | null = null;

    if (p.es_empacado) {
      // Producto empacado (tamaño fijo): se compran paquetes completos,
      // nunca una fraccion. El precio es el del/los paquete(s) real(es),
      // no un prorrateo por gramo.
      const elegido = elegirPaquete(totalGramos, p);
      costoTotal = elegido.costoTotal;
      paqueteDisplay = `Comprar: ${elegido.etiqueta}`;
      diasCobertura = Math.max(1, Math.round(elegido.gramosComprados / (totalGramos / diasVentana)));

      for (const tienda of TIENDAS) {
        const multiplicador =
          MULTIPLICADOR_TIENDA_POR_CATEGORIA[p.categoria]?.[tienda] ??
          MULTIPLICADOR_TIENDA_POR_CATEGORIA.otro[tienda];
        costoPorTienda[tienda] = redondear(costoTotal * multiplicador);
      }
    } else {
      // Producto suelto/por peso (fruta, verdura, carne de mostrador):
      // se sigue calculando por el peso exacto, como antes.
      const gramosPorPresentacion = p.gramos_por_presentacion ?? 1000;
      const factor = totalGramos / gramosPorPresentacion;
      costoTotal = redondear(factor * p.costo_estimado_mxn);

      for (const tienda of TIENDAS) {
        const multiplicador =
          MULTIPLICADOR_TIENDA_POR_CATEGORIA[p.categoria]?.[tienda] ??
          MULTIPLICADOR_TIENDA_POR_CATEGORIA.otro[tienda];
        const precioBase = p.precios_tienda?.[tienda] ?? redondear(p.costo_estimado_mxn * multiplicador);
        costoPorTienda[tienda] = redondear(factor * precioBase);
      }

      // Aqui se compra exactamente el gramaje que se necesita (no hay
      // paquete de por medio), asi que si el paciente marca "ya lo
      // compré" le alcanza justo para esta ventana que esta viendo.
      diasCobertura = diasVentana;
    }

    if (p.gramos_por_pieza && p.gramos_por_pieza > 0) {
      const piezas = Math.max(1, Math.round(totalGramos / p.gramos_por_pieza));
      const nombre = p.nombre_pieza ?? "pieza";
      cantidadDisplay = `≈ ${piezas} ${nombre}${piezas === 1 ? "" : "s"} (${Math.round(totalGramos)} g)`;
    } else if (totalGramos >= 1000) {
      cantidadDisplay = `≈ ${redondear(totalGramos / 1000)} kg`;
    } else {
      cantidadDisplay = `≈ ${Math.round(totalGramos)} g`;
    }

    const marcaReal = marcaRealPorPalabraClave.get(p.palabra_clave);
    const compraVigente = comprasVigentes?.get(p.palabra_clave);

    const producto: ProductoMandadoCalculado = {
      ...p,
      marca_sugerida: marcaReal?.marca ?? p.marca_sugerida,
      imagen_url: marcaReal?.imagen ?? p.imagen_url,
      totalGramos,
      cantidadDisplay,
      costoTotal,
      costoPorTienda,
      estimadoPorPlatillo: algunaAproximada.get(p.palabra_clave) === true,
      paqueteDisplay,
      diasCobertura,
      yaComprado: !!compraVigente,
      cubreHasta: compraVigente?.cubreHasta ?? null,
    };

    if (compraVigente) {
      cubiertos.push(producto);
    } else {
      productos.push(producto);
    }
  }

  const costoTotal = redondear(productos.reduce((acc, p) => acc + p.costoTotal, 0));

  const totalPorTienda: Record<string, number> = {};
  for (const tienda of TIENDAS) {
    totalPorTienda[tienda] = redondear(
      productos.reduce((acc, p) => acc + (p.costoPorTienda[tienda] ?? 0), 0)
    );
  }

  const gastoPorTiendaOptimizado: Record<string, number> = {};
  let totalOptimizado = 0;
  for (const p of productos) {
    let mejorTienda: Tienda = TIENDAS[0];
    let mejorPrecio = p.costoPorTienda[TIENDAS[0]];
    for (const tienda of TIENDAS) {
      if (p.costoPorTienda[tienda] < mejorPrecio) {
        mejorPrecio = p.costoPorTienda[tienda];
        mejorTienda = tienda;
      }
    }
    gastoPorTiendaOptimizado[mejorTienda] = (gastoPorTiendaOptimizado[mejorTienda] ?? 0) + mejorPrecio;
    totalOptimizado += mejorPrecio;
  }
  totalOptimizado = redondear(totalOptimizado);

  const porTienda: Record<string, { monto: number; porcentaje: number }> = {};
  for (const tienda of TIENDAS) {
    const monto = redondear(gastoPorTiendaOptimizado[tienda] ?? 0);
    porTienda[tienda] = {
      monto,
      porcentaje: totalOptimizado > 0 ? Math.round((monto / totalOptimizado) * 100) : 0,
    };
  }

  let mejorTiendaUnica: { tienda: Tienda; total: number } = {
    tienda: TIENDAS[0],
    total: totalPorTienda[TIENDAS[0]],
  };
  for (const tienda of TIENDAS) {
    if (totalPorTienda[tienda] < mejorTiendaUnica.total) {
      mejorTiendaUnica = { tienda, total: totalPorTienda[tienda] };
    }
  }

  const ahorro = redondear(mejorTiendaUnica.total - totalOptimizado);

  return {
    productos: productos.sort((a, b) => b.costoTotal - a.costoTotal),
    costoTotal,
    resumenTiendas: {
      totalPorTienda,
      optimizado: { total: totalOptimizado, porTienda },
      mejorTiendaUnica,
      ahorro,
    },
    cubiertos,
  };
}
