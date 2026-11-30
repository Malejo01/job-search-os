/**
 * Contenido del recorrido para revisar (R26-03): las pantallas que miran Ani y los testers, en los
 * mismos grupos que el menú. Cada una dice qué es en una línea y tres cosas para mirar, en palabras de
 * quien no programa. Sin imports y sin I/O: lo lee la página (servidor), el listado (cliente) y los tests.
 *
 * `route` es la ruta REAL del árbol de `apps/web/app` (con `[id]` donde hay un segmento dinámico); un test
 * verifica que existe. Es también la «pantalla» con la que se abre el feedback («Comentar esta pantalla»).
 * Los textos de esta pantalla viven acá y en `textos-recorrido.ts`, no en `textos-rediseno.ts` (ese lo
 * aprueba Ani).
 */

export const RECORRIDO_GROUPS = [
  { id: "hoy", label: "Hoy" },
  { id: "match", label: "Match" },
  { id: "cv", label: "CV" },
  { id: "tracker", label: "Tracker" },
  { id: "interview", label: "Interview" },
  { id: "academy", label: "Academy" },
  { id: "plan", label: "Plan" },
  { id: "equipo", label: "Mercado y equipo" },
  { id: "primer-uso", label: "Primer uso" },
  { id: "vacios", label: "Pantallas vacías" },
  { id: "pruebas", label: "Pruebas finales" },
] as const;

export type RecorridoGroupId = (typeof RECORRIDO_GROUPS)[number]["id"];

/**
 * Qué hace «Abrir»:
 * - `route`: va a `route` tal cual.
 * - `job`: reemplaza `[id]` por la primera oferta de quien revisa; si no tiene, va a `listRoute`.
 * - `interview`: lo mismo con una simulación (`prefer` dice cuál mirar primero).
 * - `primer-uso`: vuelve a mostrar el recorrido de primer uso en `/hoy` (lo resuelve el cliente).
 */
export type RecorridoOpen =
  | { kind: "route" }
  | { kind: "job" }
  | { kind: "interview"; prefer: "en_curso" | "terminada" }
  | { kind: "primer-uso" };

export type RecorridoScreen = {
  id: string;
  group: RecorridoGroupId;
  title: string;
  /** Una línea: qué es esta pantalla. */
  what: string;
  /** Tres cosas para mirar, pensadas para alguien que no es técnico. */
  look: readonly [string, string, string];
  /** Ruta real del árbol de `app/`; también es la pantalla del feedback. */
  route: string;
  open: RecorridoOpen;
  /** Adónde va «Abrir» cuando no hay datos para resolver `[id]`. */
  listRoute: string;
  /** Cómo llegar a mano (o por qué puede no aparecer) cuando «Abrir» no lleva directo. */
  howTo: string | null;
};

export const RECORRIDO_SCREENS: readonly RecorridoScreen[] = [
  {
    id: "hoy",
    group: "hoy",
    title: "Hoy",
    what: "Lo primero que ves al entrar: lo nuevo, lo que vence y lo que conviene hacer ahora.",
    look: [
      "Que se entienda qué hacer primero sin leer todo.",
      "Que las ofertas nuevas muestren su puntaje y una razón corta.",
      "Que en el celular ningún botón quede tapado por la burbuja del asistente.",
    ],
    route: "/hoy",
    open: { kind: "route" },
    listRoute: "/hoy",
    howTo: null,
  },
  {
    id: "match-lista",
    group: "match",
    title: "Lista de ofertas",
    what: "Todas tus ofertas, con pestañas por estado, chips para filtrar y el sello de afinidad en cada tarjeta.",
    look: [
      "Que cada tarjeta se lea de un vistazo: puesto, empresa, sello con número («Afinidad alta · 7,4/10») y, si hay, la línea «Sin confirmar: …».",
      "Que las pestañas (Por revisar, Guardadas, Ya me postulé, Descartadas y Todas) y los chips con su número cambien la lista y el contador.",
      "Que «Guardar» y «Descartar» respondan al toque y que «Deshacer» devuelva la oferta descartada.",
    ],
    route: "/jobs",
    open: { kind: "route" },
    listRoute: "/jobs",
    howTo: null,
  },
  {
    id: "match-oferta",
    group: "match",
    title: "Oferta: Resumen y sello",
    what: "La pestaña Resumen de una oferta: el sello de afinidad, «Lo importante para decidir» y la oferta en pocas palabras.",
    look: [
      "Tocá el sello: que «Cómo calculamos la afinidad» diga qué sale del aviso, qué de tu perfil y qué está sin confirmar.",
      "Que «Lo importante para decidir» muestre siempre sus 7 filas y diga «No especificado» cuando el aviso no lo dice.",
      "Que «La oferta en pocas palabras», «Qué vas a hacer» y «Qué buscan» se lean en español y no agreguen nada que el aviso no diga.",
    ],
    route: "/jobs/[id]",
    open: { kind: "job" },
    listRoute: "/jobs",
    howTo:
      "Todavía no tenés ofertas: sumá una desde «+ Agregar una oferta» en Ofertas y volvé acá.",
  },
  {
    id: "match-pestanas",
    group: "match",
    title: "Oferta con pestañas",
    what: "El detalle de una oferta ordenado en cuatro pestañas: Resumen, Requisitos, Habilidades y Postularme.",
    look: [
      "Que cada pestaña se entienda por su nombre y por el número que lleva.",
      "Que al bajar el encabezado se achique a una línea y «Guardar» siga a mano.",
      "Que al recargar o compartir el link se vuelva a la misma pestaña y que en el celular «Ir a postularme» quede abajo sin tapar nada.",
    ],
    route: "/jobs/[id]",
    open: { kind: "job" },
    listRoute: "/jobs",
    howTo:
      "Todavía no tenés ofertas: sumá una desde «+ Agregar una oferta» en Ofertas y volvé acá.",
  },
  {
    id: "match-requisitos",
    group: "match",
    title: "Requisitos y preguntas de un toque",
    what: "La pestaña Requisitos: cada requisito con lo que pide el aviso, lo que dice tu perfil y su estado.",
    look: [
      "Que «Coincide», «Sin confirmar» y «No coincide» se distingan por el texto y el ícono, no solo por el color.",
      "En una fila «Sin confirmar», respondé «¿Tenés esto?» (Sí, No o En parte) y fijate que el estado cambie.",
      "Al final, probá «¿Te sirve esta evaluación?» y «Proponer otro puntaje»: que quede claro que tu puntaje no cambia.",
    ],
    route: "/jobs/[id]",
    open: { kind: "job" },
    listRoute: "/jobs",
    howTo:
      "Todavía no tenés ofertas: sumá una desde «+ Agregar una oferta» en Ofertas y volvé acá.",
  },
  {
    id: "match-habilidades",
    group: "match",
    title: "Habilidades del puesto",
    what: "La pestaña Habilidades: las que el aviso pide para el puesto, con tu nivel o «Sin cargar».",
    look: [
      "Que aparezcan solo habilidades del puesto, no las que el aviso nombra al hablar de la empresa.",
      "Que cada una diga tu nivel o «Sin cargar» y tenga un solo botón para cargarla.",
      "Que la lista no repita habilidades ni muestre porcentajes difíciles de entender.",
    ],
    route: "/jobs/[id]",
    open: { kind: "job" },
    listRoute: "/jobs",
    howTo:
      "Todavía no tenés ofertas: sumá una desde «+ Agregar una oferta» en Ofertas y volvé acá.",
  },
  {
    id: "match-transparencia",
    group: "match",
    title: "Transparencia del aviso",
    what: "Dentro de la oferta, el bloque que dice cuánto cuenta el aviso mismo (no si te conviene).",
    look: [
      "Que se entienda que mide al aviso y no a vos.",
      "Que la lista de lo que falta sea concreta y no asuste.",
      "Que la palabra del puntaje (por ejemplo «completo» o «escueto») resulte justa.",
    ],
    route: "/jobs/[id]",
    open: { kind: "job" },
    listRoute: "/jobs",
    howTo: "Todavía no tenés ofertas: sumá una desde «Cargar oferta» en Ofertas y volvé acá.",
  },
  {
    id: "match-preparar",
    group: "match",
    title: "Preparar mi postulación",
    what: "La pestaña Postularme: revisar y adaptar tu CV para esa oferta, elegir la plantilla, el formulario y el enlace al aviso.",
    look: [
      "Probá «Revisar mi CV para esta oferta» y «Adaptar a esta oferta»: que nada entre a tu CV sin que lo aceptes.",
      "Que se pueda elegir la plantilla y descargar la versión del CV para esta oferta.",
      "Que quede claro que la postulación la hacés vos, en el sitio del aviso, con «Ir a postularme».",
    ],
    route: "/jobs/[id]/postular",
    open: { kind: "job" },
    listRoute: "/jobs",
    howTo:
      "Todavía no tenés ofertas: sumá una desde «+ Agregar una oferta» en Ofertas y volvé acá.",
  },
  {
    id: "calibracion",
    group: "match",
    title: "Calibrar la evaluación",
    what: "Entre 20 y 30 de tus ofertas, evaluadas con la versión nueva, para decir si cada puntaje te parece justo.",
    look: [
      "Marcá entre 20 y 30 ofertas variadas: distintos puestos, puntajes altos y bajos.",
      "En cada una, respondé «¿Te sirve esta evaluación?» y, si el número no te cierra, «Proponer otro puntaje» con una nota corta.",
      "Que se entienda que tus marcas no cambian el puntaje: sirven para mejorar la evaluación.",
    ],
    route: "/calibracion",
    open: { kind: "route" },
    listRoute: "/calibracion",
    howTo:
      "Si la pantalla no aparece, la ficha del aviso todavía no está prendida para tu cuenta: avisale al equipo.",
  },
  {
    id: "cv-diagnostico",
    group: "cv",
    title: "Diagnóstico del CV",
    what: "Tu CV con sus niveles: qué tiene fuerte, qué falta y qué conviene mejorar.",
    look: [
      "Que cada nivel tenga palabra y número («Sólido · 9/10», «En camino · 6/10») y que se entienda qué mide cada barra.",
      "Que cada cosa que falta traiga su botón al paso concreto para resolverla.",
      "Que, si el CV está incompleto, antes de descargar te pregunte si querés completarlo.",
    ],
    route: "/cv",
    open: { kind: "route" },
    listRoute: "/cv",
    howTo: null,
  },
  {
    id: "cv-editor",
    group: "cv",
    title: "Editor del CV y plantillas",
    what: "Tu CV en secciones que se editan, con vista previa y tres plantillas para descargar.",
    look: [
      "Que editar una sección se vea enseguida en la vista previa.",
      "Que las tres plantillas (Clásica, Moderna y Compacta) se distingan y el archivo descargado salga como la vista previa.",
      "Que la puerta «Tengo CV» o «No tengo CV» aparezca solo cuando todavía no hay nada cargado.",
    ],
    route: "/cv",
    open: { kind: "route" },
    listRoute: "/cv",
    howTo: null,
  },
  {
    id: "cv-coach",
    group: "cv",
    title: "Coach del CV (tengo CV)",
    what: "El camino «Tengo CV»: lee tu CV, te hace preguntas y propone mejoras que vos aceptás o no.",
    look: [
      "Que haya un solo botón principal («Responder y seguir») y que «Saltear esta pregunta» te deje volver después.",
      "Cerrá a mitad de camino y volvé: que «Tu CV» te ofrezca retomar el borrador sin perder nada.",
      "Que cada mejora muestre el antes y el después y no invente cosas que no hiciste.",
    ],
    route: "/cv/coach",
    open: { kind: "route" },
    listRoute: "/cv/coach",
    howTo: null,
  },
  {
    id: "cv-armar",
    group: "cv",
    title: "Armá tu CV (no tengo CV)",
    what: "El camino «No tengo CV»: una charla para armarlo desde cero, con una revisión antes de guardar.",
    look: [
      "Que el avance se vea como una lista de temas y que dictar por voz no envíe la respuesta solo.",
      "Que el resumen profesional y las habilidades blandas salgan con tus palabras y entren solo si las aceptás.",
      "Que «Esto es lo que entendí» deje corregir, quitar con «Deshacer» y cerrar con «Guardar y ver mi CV».",
    ],
    route: "/cv/armar",
    open: { kind: "route" },
    listRoute: "/cv/armar",
    howTo:
      "Si la pantalla no aparece, esa función todavía no está encendida para tu cuenta: avisale al equipo.",
  },
  {
    id: "cv-contacto",
    group: "cv",
    title: "Contacto, links y descarga",
    what: "En «Tu CV», los datos de contacto, los links y la descarga en PDF o DOCX.",
    look: [
      "Que ciudad y país vengan marcados y el teléfono no («Incluye ciudad y país, no tu dirección»).",
      "Que un link sin «https» no se acepte y que «Abrir para probarlo» abra el que cargaste.",
      "Que el PDF descargado tenga el texto seleccionable y no corte una viñeta entre dos páginas.",
    ],
    route: "/cv",
    open: { kind: "route" },
    listRoute: "/cv",
    howTo: null,
  },
  {
    id: "tracker",
    group: "tracker",
    title: "Tracker de postulaciones",
    what: "El seguimiento de las postulaciones que hiciste y lo que toca hacer con cada una.",
    look: [
      "Que cada estado (por ejemplo «sin respuesta») se entienda sin glosario.",
      "Que los avisos de seguimiento lleguen en el momento justo y no abrumen.",
      "Que cambiar el estado de una postulación sea fácil con el dedo.",
    ],
    route: "/applications",
    open: { kind: "route" },
    listRoute: "/applications",
    howTo: null,
  },
  {
    id: "interview-inicio",
    group: "interview",
    title: "Interview: inicio",
    what: "Desde acá empezás una simulación de entrevista y ves tu progreso.",
    look: [
      "Que se entienda la diferencia entre practicar con una oferta y practicar por carrera.",
      "Que el cupo del día se vea claro, sin tener que calcularlo.",
      "Que el progreso muestre algo útil cuando todavía hay pocas simulaciones.",
    ],
    route: "/interview",
    open: { kind: "route" },
    listRoute: "/interview",
    howTo: null,
  },
  {
    id: "interview-pregunta",
    group: "interview",
    title: "Interview: pregunta con voz",
    what: "Una pregunta de la simulación, que podés contestar escribiendo o con la voz.",
    look: [
      "Que el botón del micrófono se encuentre y diga qué está haciendo.",
      "Que el contador de preguntas no quede tapado por la burbuja en el celular.",
      "Que lo dictado aparezca como texto y se pueda corregir antes de enviar.",
    ],
    route: "/interview/[id]",
    open: { kind: "interview", prefer: "en_curso" },
    listRoute: "/interview",
    howTo: "Todavía no hiciste ninguna simulación: empezá una desde Interview y volvé acá.",
  },
  {
    id: "interview-devolucion",
    group: "interview",
    title: "Interview: devolución",
    what: "Lo que te dice la simulación después de cada respuesta: puntajes, un consejo y un ejemplo.",
    look: [
      "Que el consejo sea concreto y respetuoso, no una nota seca.",
      "Que el ejemplo de respuesta ayude y no suene a recetario.",
      "Que los puntajes se entiendan: qué mide cada uno.",
    ],
    route: "/interview/[id]",
    open: { kind: "interview", prefer: "terminada" },
    listRoute: "/interview",
    howTo: "Todavía no hiciste ninguna simulación: empezá una desde Interview y volvé acá.",
  },
  {
    id: "interview-informe",
    group: "interview",
    title: "Interview: informe final",
    what: "Al terminar las cinco preguntas, el resumen de cómo te fue y qué practicar.",
    look: [
      "Que el resumen se pueda leer en menos de un minuto.",
      "Que diga qué practicar primero, no solo qué salió mal.",
      "Que se pueda repetir la simulación con un toque.",
    ],
    route: "/interview/[id]",
    open: { kind: "interview", prefer: "terminada" },
    listRoute: "/interview",
    howTo: "Hace falta una simulación terminada: completá las cinco preguntas desde Interview.",
  },
  {
    id: "academy",
    group: "academy",
    title: "Academy",
    what: "Fichas cortas para entender el proceso de búsqueda, con los «?» que aparecen en la app.",
    look: [
      "Que cada ficha se lea en un par de minutos y sin vueltas.",
      "Que el «?» de una pantalla lleve a la ficha que corresponde.",
      "Que ninguna ficha prometa resultados ni suene a curso.",
    ],
    route: "/academy",
    open: { kind: "route" },
    listRoute: "/academy",
    howTo:
      "Si no ves fichas, todavía no hay ninguna aprobada. Las que están en revisión se ven en «Revisar Academy».",
  },
  {
    id: "plan",
    group: "plan",
    title: "Plan",
    what: "Qué sumar a tu perfil para acercarte a las ofertas que te interesan.",
    look: [
      "Que las sugerencias sean pocas y accionables.",
      "Que quede claro de dónde sale cada sugerencia.",
      "Que el tono acompañe y no presione.",
    ],
    route: "/plan",
    open: { kind: "route" },
    listRoute: "/plan",
    howTo: null,
  },
  {
    id: "mercado",
    group: "equipo",
    title: "Mercado",
    what: "Qué piden las ofertas de tu carrera, en gráficos con su tabla.",
    look: [
      "Que cada gráfico se entienda sin leer la tabla y que la tabla tenga los mismos números.",
      "Que con pocas ofertas diga que todavía hay pocos datos en vez de dibujar algo.",
      "Que los colores se distingan en claro y en oscuro y que cada parte tenga su etiqueta.",
    ],
    route: "/market",
    open: { kind: "route" },
    listRoute: "/market",
    howTo: null,
  },
  {
    id: "equipo",
    group: "equipo",
    title: "Panel de equipo",
    what: "Cobertura por carrera, uso, estado del informe y qué cambió, solo para mirar.",
    look: [
      "Que no haya ningún botón que cambie algo.",
      "Que el filtro del informe por estado muestre solo los puntos de ese estado.",
      "Que se entienda qué carreras están abiertas y cuáles no.",
    ],
    route: "/equipo",
    open: { kind: "route" },
    listRoute: "/equipo",
    howTo: null,
  },
  {
    id: "primer-uso",
    group: "primer-uso",
    title: "Recorrido de primer uso",
    what: "El aviso de cuatro pasos que ve una persona la primera vez que entra después del rediseño.",
    look: [
      "Que los cuatro pasos se entiendan sin conocer la app.",
      "Que se pueda saltear en cualquier momento.",
      "Que en el celular quepa entero y los botones se toquen bien.",
    ],
    route: "/hoy",
    open: { kind: "primer-uso" },
    listRoute: "/hoy",
    howTo: "«Abrir» te lleva a Hoy y lo vuelve a mostrar en este navegador.",
  },
  {
    id: "vacios",
    group: "vacios",
    title: "Pantallas sin datos",
    what: "Cómo se ve una pantalla cuando todavía no hay nada que mostrar, por ejemplo «Sin descripción».",
    look: [
      "Que el texto diga qué pasó y qué hacer, no solo «no hay nada».",
      "Que haya un botón o link claro para seguir.",
      "Que no parezca un error.",
    ],
    route: "/jobs/pending-jd",
    open: { kind: "route" },
    listRoute: "/jobs/pending-jd",
    howTo: "Si tenés avisos sin texto los vas a ver acá; si no, se muestra el estado vacío.",
  },
  {
    id: "informe-prueba",
    group: "pruebas",
    title: "Tu informe de revisión",
    what: "Donde juntás todo lo que viste, ítem por ítem, con texto, voz, capturas y documentos, y lo mandás de una vez.",
    look: [
      "Armá 2 o 3 ítems: uno con texto largo, otro dictado por voz y otro con una captura pegada con Ctrl+V.",
      "Desde el celular, sumá una foto de la galería; en la computadora, probá «Capturar esta pantalla».",
      "Cerrá la pestaña, volvé más tarde, fijate que siga todo y tocá «Enviar informe».",
    ],
    route: "/recorrido/informe",
    open: { kind: "route" },
    listRoute: "/recorrido/informe",
    howTo:
      "También se llega desde «¿Algo no anduvo?» → «Agregar al informe». Probalo en tu navegador de siempre y en el celular.",
  },
  {
    id: "textos-aprobar",
    group: "pruebas",
    title: "Aprobar los textos nuevos",
    what: "Los textos que dice Afi y los de la ayuda, para que los apruebes o propongas cómo decirlos.",
    look: [
      "Lo que dice Afi en el informe de revisión y cuando lo enviás.",
      "Lo que dice Afi con su burbuja en Hoy, Match, Interview, CV y Academy.",
      "Las preguntas frecuentes de /ayuda.",
    ],
    route: "/settings/textos",
    open: { kind: "route" },
    listRoute: "/settings/textos",
    howTo:
      "Cada texto tiene «Aprobar» o «Proponer otro». Lo que no apruebes queda pendiente en la checklist de apertura.",
  },
];

export type RecorridoTargets = {
  /** Primera oferta de quien revisa (la más reciente), o null. */
  jobId: string | null;
  /** Simulación en curso más reciente, o null. */
  interviewActiveId: string | null;
  /** Simulación terminada más reciente, o null. */
  interviewDoneId: string | null;
};

export const NO_TARGETS: RecorridoTargets = {
  jobId: null,
  interviewActiveId: null,
  interviewDoneId: null,
};

/**
 * Adónde lleva «Abrir». `resolved` es falso cuando hacen falta datos que quien revisa no tiene todavía: el
 * link cae en la lista (`listRoute`) y la pantalla muestra `howTo`. Para el primer uso devuelve `/hoy` y el
 * cliente se ocupa de volver a mostrarlo.
 */
export function resolveOpen(
  screen: RecorridoScreen,
  targets: RecorridoTargets,
): { href: string; resolved: boolean } {
  const open = screen.open;
  if (open.kind === "route" || open.kind === "primer-uso") {
    return { href: screen.route, resolved: true };
  }
  const id =
    open.kind === "job"
      ? targets.jobId
      : open.prefer === "en_curso"
        ? (targets.interviewActiveId ?? targets.interviewDoneId)
        : (targets.interviewDoneId ?? targets.interviewActiveId);
  if (!id) return { href: screen.listRoute, resolved: false };
  return { href: screen.route.replace("[id]", encodeURIComponent(id)), resolved: true };
}

/**
 * La ruta de una pantalla del recorrido a la altura de las rutas del informe de revisión (R35-07): se corta en el
 * primer segmento dinámico, igual que hace `scripts/gen-informe-revision-datos.mjs` con «Cómo verlo».
 * «/jobs/[id]/postular» -> «/jobs».
 */
export function rutaBase(route: string): string {
  return route.split("[")[0]!.replace(/\/+$/, "") || "/";
}

/** Los puntos del informe que tocan una pantalla: los que comparten su ruta base. Sin ruta no hay puntos. */
export function puntosDePantalla<T extends { ruta: string | null }>(
  route: string,
  puntos: readonly T[],
): T[] {
  const base = rutaBase(route);
  return puntos.filter((p) => p.ruta === base);
}

/** Clave de `localStorage` con lo ya revisado, por persona y por versión de la lista (r36: la vuelta del 30/11 empieza de cero). */
export function recorridoKey(userId: string): string {
  return `jso-recorrido:r36:${userId}`;
}

/** Lee lo guardado: solo ids de pantallas que existen; cualquier otra cosa se ignora. */
export function parseReviewed(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const known = new Set(RECORRIDO_SCREENS.map((s) => s.id));
    return [...new Set(data.filter((x): x is string => typeof x === "string" && known.has(x)))];
  } catch {
    return [];
  }
}
