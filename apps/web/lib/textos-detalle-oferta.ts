/**
 * Textos del detalle de una oferta con pestañas (R35-01). Voz de `docs/MARCA.md`: voseo, sin
 * prometer nada. La lógica de `packages/pipeline/src/job-detail-tabs.ts` devuelve códigos y
 * números; acá se traducen. Los componentes de cliente reciben estos textos ya resueltos como
 * props: este archivo no viaja al navegador.
 */
export const DETALLE_OFERTA_TEXTOS = {
  /** Nombre accesible de la lista de pestañas. */
  pestanasNombre: "Secciones de la oferta",
  pestanas: {
    resumen: "Resumen",
    requisitos: "Requisitos",
    habilidades: "Habilidades",
    postularme: "Postularme",
  },
  /** Lo que suma la pestaña, debajo del nombre. `{n}` es un entero positivo. */
  numero: {
    sin_confirmar: "{n} sin confirmar",
    sin_cargar: "{n} sin cargar",
    sin_evaluar: "Sin evaluar",
  },
  encabezado: {
    /** Link de texto: el aviso original ya no es un bloque aparte. */
    verAviso: "Ver el aviso original",
    verAvisoExterno: " (se abre en otra pestaña)",
    afinidad: "Ver cómo calculamos la afinidad",
    puntajeCompacto: "{n} de 10",
    sinEvaluarCompacto: "Sin evaluar",
  },
  habilidades: {
    /** Antes de evaluar y sin habilidades que el aviso mencione. */
    vacioSinEvaluar: "Todavía no evaluamos esta oferta, así que no hay habilidades para mostrar.",
  },
  requisitos: {
    /** Pestaña Requisitos antes de evaluar: lleva al botón y aclara qué falta. */
    sinEvaluarTitulo: "Sin evaluar",
  },
  postularme: {
    titulo: "Postularme",
    intro:
      "Acá preparás tu postulación con lo que ya tenés: el CV para esta oferta, el formulario y los pasos finales. Nada se envía desde la app.",
    abrirPreparar: "Preparar mi postulación: CV para esta oferta",
  },
} as const;

/** Reemplaza `{n}` por el número. */
export function numeroDePestana(
  kind: keyof typeof DETALLE_OFERTA_TEXTOS.numero,
  n?: number,
): string {
  return DETALLE_OFERTA_TEXTOS.numero[kind].replace("{n}", String(n ?? 0));
}
