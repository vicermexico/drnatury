"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

interface Padecimiento {
  id: string;
  nombre: string;
}

interface Nutriente {
  id: string;
  nombre: string;
  tipo: string;
}

// ---------------------------------------------------------------------
// Analizador del informe resumido del escáner corporal.
//
// La terapeuta puede pegar el texto del "Informe de síntesis" (el que da
// el programa del escáner) en vez de llenar todo a mano. Aquí sacamos
// SOLO los datos de referencia (peso, estatura, y qué sistemas salieron
// fuera de rango) para marcar los padecimientos/nutrientes que ya existen
// en nuestro catálogo. Nunca copiamos los "Consejos de Experto" del
// informe -- esos son del programa del escáner, no nuestros.
//
// El formato del informe varía de paciente a paciente (a veces trae unos
// sistemas, a veces otros), así que esto es un apoyo para ir más rápido:
// la terapeuta siempre revisa y ajusta las casillas antes de guardar.
// ---------------------------------------------------------------------

function quitarAcentos(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// ---------------------------------------------------------------------
// Este mapeo se construyó revisando a fondo el propio programa del
// escáner (Sistema Cuántico Bio-Eléctrico): tiene 49 categorías posibles
// ("Sistemas") con 324 mediciones distintas en total (Cardiovascular,
// Función Hepática/Renal/Pancreática/Pulmonar, Nervio Cerebral,
// Oligoelementos, Vitaminas, Aminoácidos, Próstata, Ginecología, Piel,
// Tiroides, Metales Pesados, Alergias, etc.). Cada paciente solo muestra
// las que salieron fuera de rango, así que varía mucho de uno a otro --
// por eso las claves de abajo cubren TODO el catálogo del programa, no
// solo lo que trae un informe en particular.
//
// Quedaron fuera (a propósito) categorías del escáner que no tienen un
// padecimiento o nutriente equivalente en nuestro catálogo, o que no son
// clínicamente accionables para una dieta (ej. "Meridianos de
// Acupuntura", "Nivel de Conciencia Humana", "Inteligencia Adolescente",
// "TDAH", "Esperma y Semen", "Senos", "Lecitina"). Si alguna de esas le
// sale marcada a un paciente, la terapeuta la agrega a mano en el campo
// de "otro padecimiento".
// ---------------------------------------------------------------------

// Cada entrada: si el texto de la fila (sistema + objeto analizado)
// contiene alguna de estas palabras clave, se marca el padecimiento
// correspondiente. "soloSexo" evita marcar cosas que no aplican (ej. no
// marcar Próstata en una mujer, aunque el informe lo mencione).
const MAPA_PADECIMIENTOS: { claves: string[]; nombre: string; soloSexo?: "M" | "F" }[] = [
  // R08 Nervio Cerebral
  {
    claves: ["nervio cerebral", "sistema nervioso", "memoria", "nervio craneal", "arterioesclerosis cerebral"],
    nombre: "Sistema Nervioso",
  },
  { claves: ["indice de emocion", "ansiedad", "estres"], nombre: "Ansiedad" },
  { claves: ["mareo", "vertigo"], nombre: "Mareos / Vértigo" },
  // R01 Cardiovasculares y Cerebrovasculares / R51 Pulso Cerebro y Corazon
  {
    claves: [
      "cardiovascular",
      "cerebrovascular",
      "perfusion coronaria",
      "ventricular",
      "vaso sanguineo",
      "miocardial",
      "volumen de latido",
      "pulso cerebro y corazon",
      "resistencia periferica",
      "saturacion de oxigeno en la sangre",
    ],
    nombre: "Resistencia vascular",
  },
  { claves: ["presion alta", "hipertension"], nombre: "Presión alta" },
  { claves: ["presion baja", "hipotension"], nombre: "Presión baja" },
  // Digestivo alto
  { claves: ["esofag"], nombre: "Esofagitis" },
  { claves: ["ulcera"], nombre: "Úlcera gástrica" },
  { claves: ["diverticul"], nombre: "Diverticulosis" },
  { claves: ["colitis"], nombre: "Colitis" },
  // R32 Función del Intestino Grueso
  { claves: ["intestino grueso", "colon", "intestinal bacteriano", "intraluminal"], nombre: "Intestino inflamado" },
  { claves: ["intestino", "estrenimiento"], nombre: "Estreñimiento" },
  { claves: ["hemorroide"], nombre: "Hemorroides" },
  // R02 Función Gastrointestinal
  {
    claves: [
      "gastrointestinal",
      "pepsina",
      "peristalsis gastrica",
      "absorcion gastrica",
      "peristalsis del intestino delgado",
      "absorcion del intestino delgado",
      "digestion",
    ],
    nombre: "Gastritis / Reflujo",
  },
  // R03 Función Hepática
  {
    claves: [
      "hepatica",
      "higado",
      "hepatico",
      "metabolismo de las proteinas",
      "funcion de produccion de energia",
      "funcion de desintoxicacion",
      "funcion de secrecion de bilis",
      "grasa en el higado",
    ],
    nombre: "Higado",
  },
  // R04 Función de la Vesícula Biliar
  {
    claves: ["vesicula", "seroglobulina", "bilirrubina", "fosfatasa alcalina (alp)", "acidos biliares"],
    nombre: "Vesícula (lodo/piedras)",
  },
  // R06 Función Renal
  { claves: ["acido urico"], nombre: "Ácido úrico" },
  {
    claves: ["renal", "rinon", "urobilinogeno", "nitrogeno ureico", "proteinuria"],
    nombre: "Riñon",
  },
  // R10 Densidad Mineral Ósea / R25 Índice de crecimiento óseo / R09 Padecimientos Óseos
  {
    claves: [
      "crecimiento oseo",
      "osteocalcina",
      "fosfatasa alcalina osea",
      "densidad osea",
      "densidad mineral osea",
      "huesos largos",
      "cartilagos en huesos cortos",
      "linea epifisaria",
      "osteoclasto",
      "perdida de calcio",
      "hiperplasia osea",
      "osteoporosis",
      "padecimientos oseos",
    ],
    nombre: "Osteoporosis / Densidad ósea baja",
  },
  // R11 Enfermedad de Hueso Reumatoide
  {
    claves: ["cartilago", "articula", "calcificacion cervical", "calcificacion lumbar"],
    nombre: "Desgaste de cartílago",
  },
  { claves: ["artritis", "reumatismo", "reumatoide"], nombre: "Artritis / Reumatismo" },
  // R12 Glucosa en la sangre / R05 Función Pancreática
  { claves: ["glucosa", "insulina", "glucosa en orina"], nombre: "Glucosa" },
  { claves: ["pancreas", "pancreatica", "polipeptido pancreatico", "glucagon"], nombre: "Páncreas / Resistencia a la insulina" },
  // R14 Toxina Humana / R27 Metales Pesados
  {
    claves: [
      "toxina humana",
      "pesticida",
      "metales pesados",
      "radiacion electromagnetica",
      "radicales libres",
      "bebidas carbonatadas",
      "plomo",
      "mercurio",
      "cadmio",
      "cromo",
      "arsenico",
      "antimonio",
      "talio",
      "aluminio",
    ],
    nombre: "Toxinas / Metales pesados",
  },
  // R30 Obesidad / R52 Lipidos Sanguineos / R62 Ácido graso
  {
    claves: [
      "trigliceridos",
      "obesidad",
      "tejido adiposo",
      "hiperinsulinemia",
      "nucleo hipotalmico",
      "metabolismo lipidico",
    ],
    nombre: "Triglicéridos",
  },
  { claves: ["colesterol", "lipidos sanguineos", "lipo proteinas", "lipoproteina de baja densidad"], nombre: "Colesterol" },
  // R19 Piel / R31 Colágeno
  {
    claves: [
      "piel",
      "colageno",
      "melanina",
      "humectacion cutanea",
      "grasa cutanea",
      "inmunidad cutanea",
      "dilatacion cutanea",
      "elasticidad cutanea",
      "endurecimiento cutaneo",
      "radicales libres cutaneos",
      "cabello y piel",
    ],
    nombre: "Piel",
  },
  // R26 Ojo
  {
    claves: [
      "ojo",
      "arrugas de colageno",
      "zeaxantina",
      "flacidez",
      "bolsas en los ojos",
      "circulos oscuros",
      "fatiga visual",
      "obstruccion linfatica",
    ],
    nombre: "Vista / Salud ocular",
  },
  // R33 Tiroides
  {
    claves: ["tiroide", "tiroxina", "tiroglobulina", "triyodotironina"],
    nombre: "Tiroides",
  },
  // R07 Función Pulmonar / R60 Función respiratoria
  {
    claves: [
      "pulmon",
      "respirator",
      "capacidad vital",
      "capacidad pulmonar total",
      "vias aereas",
      "oxigeno arterial",
      "volumen corriente",
      "volumen inspiratorio",
      "capacidad residual funcional",
      "volumen residual",
    ],
    nombre: "Pulmón / Función respiratoria",
  },
  // R21 Sistema Inmunológico / R58 Inmunidad humana integral
  {
    claves: [
      "inmunolog",
      "ganglios linfaticos",
      "amigdalas",
      "medula osea",
      "bazo",
      "timo",
      "inmunoglobulina",
      "inmunidad humana",
      "celulas inmunes",
      "molecula inmune",
      "inmunidad humoral",
    ],
    nombre: "Sistema inmunológico bajo",
  },
  { claves: ["alergia"], nombre: "Alergias" },
  { claves: ["tuberculosis"], nombre: "Tuberculosis" },
  // R16 Próstata
  {
    claves: ["prostata", "prostatitis", "hiperplasia prostatica", "calcificacion prostatica"],
    nombre: "Próstata / Prostatitis",
    soloSexo: "M",
  },
  // R17 Función Sexual Masculina / R41 Hormona Masculina
  {
    claves: ["hormona masculina", "testosterona", "gonadotropina", "transmisor de la ereccion", "androgeno"],
    nombre: "Disfunción hormonal masculina",
    soloSexo: "M",
  },
  // R18 Ginecología / R42 Hormona Femenina / R54 Cyclo Menstrual
  {
    claves: [
      "hormona femenina",
      "ginecolog",
      "ovario",
      "menstrual",
      "vaginitis",
      "enfermedad inflamatoria pelvica",
      "annexitis",
      "cervicitis",
      "quistes ovaricos",
    ],
    nombre: "Salud hormonal femenina",
    soloSexo: "F",
  },
  // R20 Sistema Endocrino (lo que no sea tiroides, queda como "general")
  {
    claves: [
      "sistema endocrino",
      "glandulas paratiroides",
      "glandulas suprarrenales",
      "glandula pituitaria",
      "glandula pineal",
      "secrecion del timo",
      "secrecion glandular",
    ],
    nombre: "Sistema hormonal",
  },
];

// Para vitaminas/aminoácidos/coenzimas/minerales: alias cortos -> nombre
// exacto del nutriente en nuestro catálogo (nutrientes solo tiene una
// lista fija y chica, ver tabla `nutrientes`). El escáner reporta más
// cosas de las que tenemos (ej. Selenio, Lisina, Biotina): esas se dejan
// sin marcar porque no existen todavía como nutriente en el sistema.
const MAPA_NUTRIENTES: { claves: string[]; nombre: string }[] = [
  { claves: ["triptofano"], nombre: "Triptófano" },
  { claves: ["coenzima q10", "q10"], nombre: "Coenzima Q10" },
  { claves: ["calcio"], nombre: "Calcio" },
  { claves: ["hierro"], nombre: "Hierro" },
  { claves: ["magnesio"], nombre: "Magnesio" },
  { claves: ["zinc"], nombre: "Zinc" },
  {
    claves: ["acido linoleico", "acido linolenico", "acido araquidonico", "acido graso esencial", "omega"],
    nombre: "Omega 3",
  },
  { claves: ["vitamina b1", "vitamina b2", "vitamina b3", "vitamina b6", "complejo b"], nombre: "Complejo B" },
  { claves: ["vitamina b12"], nombre: "Vitamina B12" },
  { claves: ["vitamina c"], nombre: "Vitamina C" },
  { claves: ["vitamina d"], nombre: "Vitamina D" },
];

interface ResultadoAnalisis {
  estaturaCm: string | null;
  pesoKg: string | null;
  // El informe trae dos secciones: "Acerca de lo oculto" (lo que ya se ve
  // como problema, osea PRIORIDAD) y "Acerca de los problemas de salud"
  // (tendencias a futuro, osea TENDENCIA). Se detectan por separado para
  // poder marcar cada padecimiento en su grupo correcto.
  padecimientosPrioridad: string[]; // nombres
  padecimientosTendencia: string[]; // nombres
  nutrientesDetectados: string[]; // nombres (no se separa por grupo)
  lineasFueraDeRango: number;
}

// Encabezados que marcan el inicio de cada sección del informe. Se busca
// por coincidencia parcial (sin acentos, insensible a mayúsculas) porque el
// texto exacto que sigue al encabezado puede variar un poco según cómo lo
// exporte el programa del escáner (ej. "problemas probablemente" o
// "tendencias sub" pueden venir pegados o en el siguiente renglón).
const ENCABEZADO_PRIORIDAD = "acerca de lo oculto";
const ENCABEZADO_TENDENCIA = "acerca de los problemas de salud";

function analizarInformeEscaner(texto: string): ResultadoAnalisis {
  const resultado: ResultadoAnalisis = {
    estaturaCm: null,
    pesoKg: null,
    padecimientosPrioridad: [],
    padecimientosTendencia: [],
    nutrientesDetectados: [],
    lineasFueraDeRango: 0,
  };

  // Sexo (para no marcar cosas que no aplican, ej. próstata en mujeres).
  let sexo: "M" | "F" | null = null;
  const matchSexo = texto.match(/sexo:\s*(masculino|femenino)/i);
  if (matchSexo) sexo = matchSexo[1].toLowerCase() === "masculino" ? "M" : "F";

  // Complexión: "150cm, 65kg" (a veces con punto o coma de decimales).
  const matchComplexion = texto.match(/complexi[oó]n:\s*(\d+)\s*cm,\s*([\d.,]+)\s*kg/i);
  if (matchComplexion) {
    resultado.estaturaCm = matchComplexion[1];
    resultado.pesoKg = matchComplexion[2].replace(",", ".");
  }

  const padecimientosPrioridadSet = new Set<string>();
  const padecimientosTendenciaSet = new Set<string>();
  const nutrientesSet = new Set<string>();

  const filaRegex = /^(.+?)\s+(\d+[.,]\d+)\s*-\s*(\d+[.,]\d+)\s+(\d+[.,]\d+)\s*$/;

  // Antes de ver cualquier encabezado de sección, si ya viene una fila con
  // datos se trata como "tendencia" por default (mismo criterio que se usa
  // al mostrarlo al paciente cuando no se sabe el grupo).
  let seccionActual: "prioridad" | "tendencia" = "tendencia";

  for (const lineaCruda of texto.split("\n")) {
    const linea = lineaCruda.trim();
    if (!linea) continue;

    const lineaNorm = quitarAcentos(linea);
    if (lineaNorm.includes(ENCABEZADO_PRIORIDAD)) {
      seccionActual = "prioridad";
      continue;
    }
    if (lineaNorm.includes(ENCABEZADO_TENDENCIA)) {
      seccionActual = "tendencia";
      continue;
    }

    const m = linea.match(filaRegex);
    if (!m) continue;

    const [, etiqueta, minStr, maxStr, valorStr] = m;
    const min = Number(minStr.replace(",", "."));
    const max = Number(maxStr.replace(",", "."));
    const valor = Number(valorStr.replace(",", "."));
    if (Number.isNaN(min) || Number.isNaN(max) || Number.isNaN(valor)) continue;

    const fueraDeRango = valor < min || valor > max;
    if (!fueraDeRango) continue;
    resultado.lineasFueraDeRango += 1;

    const etiquetaNorm = quitarAcentos(etiqueta);
    const padecimientosSetDeLaSeccion =
      seccionActual === "prioridad" ? padecimientosPrioridadSet : padecimientosTendenciaSet;

    for (const entrada of MAPA_PADECIMIENTOS) {
      if (entrada.soloSexo && sexo && entrada.soloSexo !== sexo) continue;
      if (entrada.claves.some((clave) => etiquetaNorm.includes(clave))) {
        padecimientosSetDeLaSeccion.add(entrada.nombre);
      }
    }
    for (const entrada of MAPA_NUTRIENTES) {
      if (entrada.claves.some((clave) => etiquetaNorm.includes(clave))) {
        nutrientesSet.add(entrada.nombre);
      }
    }
  }

  // Si un padecimiento salió detectado en ambas secciones, se queda solo
  // como prioridad (es lo más alto que se detectó para ese padecimiento).
  for (const nombre of padecimientosPrioridadSet) {
    padecimientosTendenciaSet.delete(nombre);
  }

  resultado.padecimientosPrioridad = Array.from(padecimientosPrioridadSet);
  resultado.padecimientosTendencia = Array.from(padecimientosTendenciaSet);
  resultado.nutrientesDetectados = Array.from(nutrientesSet);
  return resultado;
}

interface PacienteOpcion {
  id: string;
  name: string;
  phone: string | null;
  birth_date: string | null;
}

export function RecetaForm({
  padecimientos,
  nutrientes,
}: {
  padecimientos: Padecimiento[];
  nutrientes: Nutriente[];
}) {
  const router = useRouter();

  const [busqueda, setBusqueda] = useState("");
  const [opciones, setOpciones] = useState<PacienteOpcion[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [busquedaHecha, setBusquedaHecha] = useState(false);
  const [paciente, setPaciente] = useState<PacienteOpcion | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Nombre de la persona para la que es esta dieta en especifico. Varias
  // personas pueden compartir un solo celular/cuenta (ej. mama y 2 hijos),
  // asi que este nombre puede ser distinto al de la cuenta del paciente
  // (paciente.name) -- por default se precarga igual, pero la terapeuta lo
  // puede cambiar antes de guardar.
  const [nombreDieta, setNombreDieta] = useState("");

  const [mostrarRegistro, setMostrarRegistro] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoTelefono, setNuevoTelefono] = useState("");
  const [registrando, setRegistrando] = useState(false);
  const [errorRegistro, setErrorRegistro] = useState<string | null>(null);

  const [estaturaCm, setEstaturaCm] = useState("");
  const [pesoKg, setPesoKg] = useState("");
  const [objetivoPeso, setObjetivoPeso] = useState<"bajar_peso" | "mantener" | "aumentar_masa">(
    "mantener"
  );
  const [nivelActividad, setNivelActividad] = useState<
    "sedentario" | "ligero" | "moderado" | "activo" | "muy_activo"
  >("sedentario");
  const [padecimientosPrioridadSel, setPadecimientosPrioridadSel] = useState<Set<string>>(
    new Set()
  );
  const [padecimientosTendenciaSel, setPadecimientosTendenciaSel] = useState<Set<string>>(
    new Set()
  );
  const [padecimientoNuevo, setPadecimientoNuevo] = useState("");
  const [nutrientesSel, setNutrientesSel] = useState<Set<string>>(new Set());
  const [productosNecesarios, setProductosNecesarios] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exito, setExito] = useState<{ id: string } | null>(null);

  const [mostrarPegarInforme, setMostrarPegarInforme] = useState(false);
  const [textoInforme, setTextoInforme] = useState("");
  const [resumenAnalisis, setResumenAnalisis] = useState<{
    padecimientosPrioridad: string[];
    padecimientosTendencia: string[];
    nutrientes: string[];
    sinCoincidencias: number;
  } | null>(null);

  function onAnalizarInforme() {
    setResumenAnalisis(null);
    if (!textoInforme.trim()) return;

    const resultado = analizarInformeEscaner(textoInforme);

    if (resultado.estaturaCm) setEstaturaCm(resultado.estaturaCm);
    if (resultado.pesoKg) setPesoKg(resultado.pesoKg);

    const nuevosPrioridad = new Set(padecimientosPrioridadSel);
    for (const nombre of resultado.padecimientosPrioridad) {
      const encontrado = padecimientos.find((p) => p.nombre === nombre);
      if (encontrado) nuevosPrioridad.add(encontrado.id);
    }
    setPadecimientosPrioridadSel(nuevosPrioridad);

    const nuevosTendencia = new Set(padecimientosTendenciaSel);
    for (const nombre of resultado.padecimientosTendencia) {
      const encontrado = padecimientos.find((p) => p.nombre === nombre);
      // Si ya quedó marcado como prioridad, no lo duplicamos en tendencia.
      if (encontrado && !nuevosPrioridad.has(encontrado.id)) nuevosTendencia.add(encontrado.id);
    }
    setPadecimientosTendenciaSel(nuevosTendencia);

    const nuevosNutrientes = new Set(nutrientesSel);
    for (const nombre of resultado.nutrientesDetectados) {
      const encontrado = nutrientes.find((n) => n.nombre === nombre);
      if (encontrado) nuevosNutrientes.add(encontrado.id);
    }
    setNutrientesSel(nuevosNutrientes);

    setResumenAnalisis({
      padecimientosPrioridad: resultado.padecimientosPrioridad,
      padecimientosTendencia: resultado.padecimientosTendencia,
      nutrientes: resultado.nutrientesDetectados,
      sinCoincidencias:
        resultado.lineasFueraDeRango -
        resultado.padecimientosPrioridad.length -
        resultado.padecimientosTendencia.length -
        resultado.nutrientesDetectados.length,
    });
  }

  useEffect(() => {
    if (paciente) {
      setOpciones([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (busqueda.trim().length < 2) {
      setOpciones([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setBuscando(true);
      setBusquedaHecha(false);
      try {
        const res = await fetch(`/api/pacientes/buscar?q=${encodeURIComponent(busqueda.trim())}`);
        const data = await res.json();
        setOpciones(Array.isArray(data) ? data : []);
      } catch {
        setOpciones([]);
      } finally {
        setBuscando(false);
        setBusquedaHecha(true);
      }
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [busqueda, paciente]);

  // Cada vez que se selecciona/registra un paciente, se precarga el nombre
  // de la dieta con el nombre de la cuenta -- la terapeuta lo puede cambiar
  // despues si la dieta es para otra persona que comparte ese celular.
  useEffect(() => {
    setNombreDieta(paciente?.name ?? "");
  }, [paciente]);

  function abrirRegistro() {
    setErrorRegistro(null);
    setNuevoNombre(busqueda.trim());
    setNuevoTelefono("");
    setMostrarRegistro(true);
  }

  async function onRegistrarPaciente() {
    setErrorRegistro(null);

    const nombre = nuevoNombre.trim();
    const telefono = nuevoTelefono.replace(/\D/g, "");
    if (!nombre) {
      setErrorRegistro("Escribe el nombre del paciente.");
      return;
    }
    if (telefono.length < 10) {
      setErrorRegistro("Ingresa un teléfono válido de 10 dígitos.");
      return;
    }

    setRegistrando(true);
    try {
      const res = await fetch("/api/patients/quick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nombre, phone: telefono }),
      });
      const data = await res.json();
      if (res.status === 409 && data?.profile) {
        // Ya existía un paciente con ese teléfono: lo seleccionamos directo.
        setPaciente(data.profile);
        setMostrarRegistro(false);
        setOpciones([]);
        return;
      }
      if (!res.ok) {
        setErrorRegistro(data?.message || "No se pudo registrar al paciente.");
        return;
      }
      setPaciente({ id: data.id, name: data.name, phone: data.phone, birth_date: null });
      setMostrarRegistro(false);
      setOpciones([]);
    } catch {
      setErrorRegistro("Error de conexión. Intenta de nuevo.");
    } finally {
      setRegistrando(false);
    }
  }

  function toggle(set: Set<string>, id: string, setter: (s: Set<string>) => void) {
    const copia = new Set(set);
    if (copia.has(id)) copia.delete(id);
    else copia.add(id);
    setter(copia);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!paciente) {
      setErrorMsg("Selecciona un paciente de la lista de búsqueda.");
      return;
    }
    if (!nombreDieta.trim()) {
      setErrorMsg("Escribe el nombre de la persona para la que es esta dieta.");
      return;
    }
    if (
      padecimientosPrioridadSel.size === 0 &&
      padecimientosTendenciaSel.size === 0 &&
      nutrientesSel.size === 0 &&
      !padecimientoNuevo.trim()
    ) {
      setErrorMsg("Marca al menos un padecimiento o una deficiencia de nutriente.");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/recetas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: paciente.id,
          patient_name: nombreDieta.trim(),
          patient_phone: paciente.phone ?? "",
          fecha_nacimiento: paciente.birth_date,
          estatura_cm: estaturaCm ? Number(estaturaCm) : null,
          peso_kg: pesoKg ? Number(pesoKg) : null,
          objetivo_peso: objetivoPeso,
          nivel_actividad: nivelActividad,
          padecimientos: padecimientos
            .filter((p) => padecimientosPrioridadSel.has(p.id) || padecimientosTendenciaSel.has(p.id))
            .map((p) => ({
              id: p.id,
              nombre: p.nombre,
              grupo: padecimientosPrioridadSel.has(p.id)
                ? ("prioridad" as const)
                : ("tendencia" as const),
            })),
          padecimiento_nuevo_nombre: padecimientoNuevo.trim() || null,
          nutrientes: nutrientes
            .filter((n) => nutrientesSel.has(n.id))
            .map((n) => ({ id: n.id, nombre: n.nombre })),
          productos_necesarios: productosNecesarios || null,
          observaciones: observaciones || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.message || "No se pudo guardar la receta.");
        return;
      }
      setExito({ id: data.id });
    } catch {
      setErrorMsg("Error de conexión. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (exito) {
    return (
      <div className="rounded-lg border border-green-300 bg-green-50 p-4">
        <p className="font-medium text-green-800">
          ✅ Receta guardada. Se generó el plan de 30 días en el panel del paciente.
        </p>
        <button
          className="mt-3 text-sm underline text-green-700"
          onClick={() => router.refresh()}
        >
          Crear otra receta
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium mb-1">Paciente</label>
        {paciente ? (
          <div className="flex items-center justify-between rounded-md border p-2">
            <div>
              <p className="font-medium">{paciente.name}</p>
              <p className="text-xs text-gray-500">{paciente.phone}</p>
            </div>
            <button
              type="button"
              className="text-sm text-blue-600 underline"
              onClick={() => {
                setPaciente(null);
                setBusqueda("");
              }}
            >
              Cambiar
            </button>
          </div>
        ) : null}
        {paciente && (
          <div className="mt-3">
            <label className="block text-sm font-medium mb-1">
              ¿Para quién es esta dieta?
            </label>
            <input
              className="w-full rounded-md border p-2"
              placeholder="Nombre de la persona"
              value={nombreDieta}
              onChange={(e) => setNombreDieta(e.target.value)}
            />
            <p className="text-xs text-gray-500 mt-1">
              Si en este celular agendan varias personas (ej. mamá e hijos), escribe
              aquí el nombre de la persona para la que es esta dieta en específico —
              así en su app sale claro de quién es cada receta.
            </p>
          </div>
        )}
        {!paciente && (
          <div className="relative">
            <input
              className="w-full rounded-md border p-2"
              placeholder="Busca por nombre o teléfono..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setMostrarRegistro(false);
              }}
            />
            {buscando && <p className="text-xs text-gray-400 mt-1">Buscando...</p>}
            {opciones.length > 0 && (
              <ul className="absolute z-10 w-full bg-white border rounded-md mt-1 max-h-56 overflow-auto shadow">
                {opciones.map((op) => (
                  <li key={op.id}>
                    <button
                      type="button"
                      className="w-full text-left p-2 hover:bg-gray-50"
                      onClick={() => {
                        setPaciente(op);
                        setOpciones([]);
                      }}
                    >
                      <span className="font-medium">{op.name}</span>{" "}
                      <span className="text-xs text-gray-500">{op.phone}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {!buscando &&
              busquedaHecha &&
              opciones.length === 0 &&
              busqueda.trim().length >= 2 &&
              !mostrarRegistro && (
                <div className="mt-2 rounded-md border border-dashed p-2">
                  <p className="text-xs text-gray-500">
                    No encontramos ningún paciente con &quot;{busqueda.trim()}&quot;.
                  </p>
                  <button
                    type="button"
                    className="mt-1 text-sm text-blue-600 underline"
                    onClick={abrirRegistro}
                  >
                    + Registrar paciente nuevo
                  </button>
                </div>
              )}

            {mostrarRegistro && (
              <div className="mt-2 rounded-md border p-3 space-y-2 bg-gray-50">
                <p className="text-sm font-medium">Registrar paciente nuevo</p>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Nombre completo</label>
                  <input
                    className="w-full rounded-md border p-2 text-sm"
                    value={nuevoNombre}
                    onChange={(e) => setNuevoNombre(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Teléfono (10 dígitos)</label>
                  <input
                    className="w-full rounded-md border p-2 text-sm"
                    placeholder="81XXXXXXXX"
                    value={nuevoTelefono}
                    onChange={(e) => setNuevoTelefono(e.target.value)}
                  />
                </div>
                {errorRegistro && <p className="text-xs text-red-600">{errorRegistro}</p>}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={registrando}
                    onClick={onRegistrarPaciente}
                    className="rounded-md bg-green-600 text-white text-sm px-3 py-1.5 disabled:opacity-60"
                  >
                    {registrando ? "Registrando..." : "Registrar y continuar"}
                  </button>
                  <button
                    type="button"
                    className="text-xs text-gray-500 underline"
                    onClick={() => setMostrarRegistro(false)}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-md border border-dashed p-3 bg-slate-50">
        <button
          type="button"
          className="text-sm font-medium text-blue-700 underline"
          onClick={() => setMostrarPegarInforme((v) => !v)}
        >
          {mostrarPegarInforme
            ? "Ocultar: pegar informe del escáner"
            : "📋 ¿Tienes el informe del escáner? Pégalo aquí en vez de llenar todo a mano"}
        </button>

        {mostrarPegarInforme && (
          <div className="mt-3 space-y-2">
            <p className="text-xs text-gray-500">
              Copia y pega el &quot;Informe de síntesis&quot; completo tal cual lo da el programa
              del escáner. El sistema va a sacar solo el peso, la estatura y los padecimientos que
              ya tenemos en el catálogo (no copia las recomendaciones del escáner, esas no son las
              nuestras). Siempre revisa las casillas que se marcan abajo antes de guardar.
            </p>
            <textarea
              className="w-full rounded-md border p-2 text-xs font-mono"
              rows={8}
              placeholder="Pega aquí el informe de síntesis completo..."
              value={textoInforme}
              onChange={(e) => setTextoInforme(e.target.value)}
            />
            <button
              type="button"
              onClick={onAnalizarInforme}
              disabled={!textoInforme.trim()}
              className="rounded-md bg-blue-600 text-white text-sm px-3 py-1.5 disabled:opacity-50"
            >
              Analizar y llenar formulario
            </button>

            {resumenAnalisis && (
              <div className="mt-2 rounded-md border border-blue-200 bg-blue-50 p-2 text-xs">
                <p className="font-medium text-blue-800">
                  Listo. Revisa y ajusta lo que marqué abajo:
                </p>
                {resumenAnalisis.padecimientosPrioridad.length > 0 && (
                  <p className="mt-1">
                    <span className="font-medium">Prioridad:</span>{" "}
                    {resumenAnalisis.padecimientosPrioridad.join(", ")}
                  </p>
                )}
                {resumenAnalisis.padecimientosTendencia.length > 0 && (
                  <p className="mt-1">
                    <span className="font-medium">Tendencia:</span>{" "}
                    {resumenAnalisis.padecimientosTendencia.join(", ")}
                  </p>
                )}
                {resumenAnalisis.nutrientes.length > 0 && (
                  <p className="mt-1">
                    <span className="font-medium">Nutrientes marcados:</span>{" "}
                    {resumenAnalisis.nutrientes.join(", ")}
                  </p>
                )}
                {resumenAnalisis.padecimientosPrioridad.length === 0 &&
                  resumenAnalisis.padecimientosTendencia.length === 0 &&
                  resumenAnalisis.nutrientes.length === 0 && (
                    <p className="mt-1 text-amber-700">
                      No encontré coincidencias claras con nuestro catálogo. Marca los
                      padecimientos manualmente abajo.
                    </p>
                  )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Estatura (cm)</label>
          <input
            type="number"
            className="w-full rounded-md border p-2"
            value={estaturaCm}
            onChange={(e) => setEstaturaCm(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Peso (kg)</label>
          <input
            type="number"
            className="w-full rounded-md border p-2"
            value={pesoKg}
            onChange={(e) => setPesoKg(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Objetivo de peso</label>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { valor: "bajar_peso", etiqueta: "⬇️ Bajar de peso" },
              { valor: "mantener", etiqueta: "➡️ Mantener" },
              { valor: "aumentar_masa", etiqueta: "⬆️ Aumentar masa" },
            ] as const
          ).map((op) => (
            <button
              key={op.valor}
              type="button"
              onClick={() => setObjetivoPeso(op.valor)}
              className={`rounded-md border px-2 py-2 text-xs text-center ${
                objetivoPeso === op.valor
                  ? "bg-green-600 text-white border-green-600"
                  : "bg-white"
              }`}
            >
              {op.etiqueta}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-1">
          Ajusta las porciones y calorías de las comidas que se le asignen al paciente.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Nivel de actividad física</label>
        <select
          className="w-full rounded-md border p-2 text-sm"
          value={nivelActividad}
          onChange={(e) =>
            setNivelActividad(
              e.target.value as "sedentario" | "ligero" | "moderado" | "activo" | "muy_activo"
            )
          }
        >
          <option value="sedentario">Sedentario (poco o nada de ejercicio)</option>
          <option value="ligero">Ligero (ejercicio 1-3 días/semana)</option>
          <option value="moderado">Moderado (ejercicio 3-5 días/semana)</option>
          <option value="activo">Activo (ejercicio intenso 6-7 días/semana)</option>
          <option value="muy_activo">Muy activo (deporte o trabajo físico intenso)</option>
        </select>
        <p className="text-xs text-gray-400 mt-1">
          Se usa para calcular sus calorías diarias necesarias. Si marcas &quot;Sedentario&quot;,
          su receta le recomendará caminar 20-30 minutos al día.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Padecimientos</label>
        <p className="text-xs text-gray-500 mb-2">
          Marca cada padecimiento en la columna que le corresponda: <strong>Prioridad</strong> es
          lo que ya se ve como problema hoy (&quot;Acerca de lo oculto&quot; en el informe del
          escáner), <strong>Tendencia</strong> es lo que va para allá a futuro (&quot;Acerca de los
          problemas de salud&quot;). Si pegas el informe arriba, el sistema ya los marca solo.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-1.5">
              Prioridad
            </p>
            <div className="space-y-1.5">
              {padecimientos.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={padecimientosPrioridadSel.has(p.id)}
                    onChange={() => {
                      toggle(padecimientosPrioridadSel, p.id, setPadecimientosPrioridadSel);
                      // Un padecimiento no puede estar en los dos grupos a la vez.
                      if (!padecimientosPrioridadSel.has(p.id) && padecimientosTendenciaSel.has(p.id)) {
                        toggle(padecimientosTendenciaSel, p.id, setPadecimientosTendenciaSel);
                      }
                    }}
                  />
                  {p.nombre}
                </label>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1.5">
              Tendencia
            </p>
            <div className="space-y-1.5">
              {padecimientos.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={padecimientosTendenciaSel.has(p.id)}
                    onChange={() => {
                      toggle(padecimientosTendenciaSel, p.id, setPadecimientosTendenciaSel);
                      if (!padecimientosTendenciaSel.has(p.id) && padecimientosPrioridadSel.has(p.id)) {
                        toggle(padecimientosPrioridadSel, p.id, setPadecimientosPrioridadSel);
                      }
                    }}
                  />
                  {p.nombre}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-3">
          <label className="block text-xs text-gray-500 mb-1">
            ¿No ves el padecimiento del paciente en la lista? Escríbelo aquí (opcional)
          </label>
          <input
            className="w-full rounded-md border p-2 text-sm"
            placeholder="Ej: Migraña crónica"
            value={padecimientoNuevo}
            onChange={(e) => setPadecimientoNuevo(e.target.value)}
          />
          {padecimientoNuevo.trim() && (
            <p className="text-xs text-amber-600 mt-1">
              Se guardará como padecimiento nuevo y por ahora se le armará una dieta
              general y segura, mientras el master la revisa y la afina.
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Vitaminas / aminoácidos / coenzimas que le faltan
        </label>
        <div className="grid grid-cols-2 gap-2">
          {nutrientes.map((n) => (
            <label key={n.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={nutrientesSel.has(n.id)}
                onChange={() => toggle(nutrientesSel, n.id, setNutrientesSel)}
              />
              {n.nombre}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Productos adicionales que necesita comprar (opcional)
        </label>
        <textarea
          className="w-full rounded-md border p-2"
          rows={2}
          value={productosNecesarios}
          onChange={(e) => setProductosNecesarios(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Observaciones (opcional)</label>
        <textarea
          className="w-full rounded-md border p-2"
          rows={2}
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
        />
      </div>

      {errorMsg && <p className="text-sm text-red-600">{errorMsg}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-md bg-green-600 text-white py-2 font-medium disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar y generar dieta de 30 días"}
      </button>
    </form>
  );
}
