/**
 * Textos de la pantalla `/recorrido` (R26-03) y del campo de sugerencia del feedback (R26-04). Van acá y
 * no en `textos-rediseno.ts`: ese archivo lo aprueba Ani. Sin imports: lo leen servidor y cliente.
 */
export const RECORRIDO_TEXTOS = {
  title: "Recorrido para revisar",
  intro:
    "Una lista de las pantallas para mirar con calma. Cada una dice qué es y tres cosas para fijarte. Abrila con tus datos y, si algo no te cierra, comentá esa pantalla.",
  /** «Revisaste 5 de 18» */
  progress: (done: number, total: number) => `Revisaste ${done} de ${total}`,
  look: "Qué mirar",
  open: "Abrir",
  comment: "Comentar esta pantalla",
  reviewed: "Ya la revisé",
  resetProgress: "Empezar de cero",
  noDataTitle: "Para abrir esta pantalla hace falta algo antes",
  /** Aviso cuando el navegador no deja guardar el progreso */
  noStorage: "Este navegador no guarda lo que marcás: el avance se pierde al cerrar la página.",
  menuLink: "Recorrido para revisar",
  menuHint: "Las pantallas para mirar, con qué fijarte en cada una",
  textosLink: "Revisar los textos",
  textosHint: "Aprobá o proponé otro para los textos nuevos de la app",
} as const;

/** «Tu informe» y el estado por pantalla (R35-07). Los datos salen de `informe-revision-datos.ts`. */
export const RECORRIDO_INFORME_TEXTOS = {
  /** Fecha del informe que devolvió la revisora (dd/mm) */
  fecha: "26/11",
  /** Debajo de una pantalla del recorrido: hay puntos del informe sobre ella */
  revisada: "Revisada en tu informe del {fecha}",
  revisadaDetalle: "{n} puntos del informe tocan esta pantalla.",
  titulo: "Tu informe",
  intro:
    "Los {total} puntos que devolviste en tu informe, con cómo quedó cada uno. Elegí un estado para ver la lista y entrá a la pantalla donde se ve.",
  resumen:
    "{hechos} quedaron hechos ({diferencias} con una diferencia), {parciales} parciales y {despues} para después de abrir.",
  filtro: "Estado",
  todos: "Todos",
  cuenta: "{n} de {total} puntos",
  sinFiltro: "Elegí un estado para ver los puntos.",
  vacio: "Ningún punto tiene este estado.",
  verPantalla: "Ver la pantalla",
  sinPantalla: "Sin pantalla propia",
  diferenciaTitulo: "Con una diferencia",
  estados: {
    hecho: "Hecho",
    hecho_diferencia: "Hecho, con una diferencia",
    parcial: "Parcial",
    pendiente: "Pendiente",
    despues: "Para después de abrir",
    decision: "Requiere decisión",
  },
} as const;

/** Tareas nuevas para la revisora, en el orden del plan de la R35 (§7). */
export const RECORRIDO_TAREAS_TEXTOS = {
  titulo: "Tareas nuevas",
  intro: "Seis cosas para probar en esta vuelta, en este orden.",
  items: [
    {
      id: "detalle",
      texto: "Recorré el detalle de una oferta con sus cuatro pestañas.",
      links: [{ href: "/jobs", label: "Ir a las ofertas" }],
    },
    {
      id: "cv",
      texto: "Probá el CV por los dos caminos (tengo CV y no tengo CV) y elegí una plantilla.",
      links: [{ href: "/cv", label: "Ir al CV" }],
    },
    {
      id: "mercado-equipo",
      texto: "Mirá el mercado y el panel de equipo.",
      links: [
        { href: "/market", label: "Ir al mercado" },
        { href: "/equipo", label: "Ir al equipo" },
      ],
    },
    {
      id: "calibrar",
      texto:
        "Calibrá la evaluación nueva, si la ficha del aviso está prendida para tu cuenta. Si no está prendida, la pantalla no aparece.",
      links: [{ href: "/calibracion", label: "Ir a calibrar" }],
    },
    {
      id: "computrabajo",
      texto: "Creá las alertas de Computrabajo por carrera, siguiendo la guía.",
      links: [{ href: "/ayuda", label: "Ver la guía" }],
    },
    {
      id: "ensayo",
      texto: "Conseguí las 5 personas del ensayo.",
      links: [],
    },
  ],
} as const;

export const FEEDBACK_SUGGESTION_TEXTOS = {
  label: "¿Qué te gustaría que cambie?",
  optional: "(opcional)",
  /** Aviso del diálogo cuando se abrió desde «Comentar esta pantalla» */
  screenNote: (label: string) => `Estás comentando: ${label}`,
  errorSuggestion:
    "La sugerencia es muy larga, o entre el mensaje y la sugerencia pasan el máximo. Acortá alguna de las dos.",
} as const;
