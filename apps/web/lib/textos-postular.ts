/**
 * Textos de «Preparar mi postulación» (R30-10) que viajan al navegador: viven acá, en un archivo
 * chico, para no sumar `textos-rediseno.ts` entero al First Load. `DETALLE_TEXTOS.postular` los
 * reexporta, así que la revisión de textos los ve en el mismo lugar.
 */
export const POSTULAR_CLIENTE = {
  /** Botón de salida único. `{sitio}` es el dominio del aviso (sin «www.»). */
  irA: "Ir a postularme en {sitio} ↗",
  irASinSitio: "Ir a postularme ↗",
  verOferta: "Ver oferta ↗",
  otraPestana: " (se abre en otra pestaña)",
  // Pregunta al volver: nada se marca solo
  preguntaTitulo: "¿Pudiste postularte?",
  preguntaAyuda: "Lo marcamos por lo que digas: la app no puede verlo en el sitio de la empresa.",
  preguntaSi: "Sí",
  preguntaNo: "No",
} as const;

/**
 * Textos de la pestaña Postularme (R35-05). Los usa solo el servidor: no viajan al navegador.
 * Sin promesas: «legible por sistemas de selección» (ADR-050), nunca «compatible con ATS».
 */
export const POSTULARME_TEXTOS = {
  intro:
    "Acá juntás lo que ya tenés para esta oferta. Nada se envía desde la app: la postulación la hacés vos en el sitio del aviso.",
  plantilla: {
    titulo: "Plantilla del CV",
    ayuda: "Las tres son legibles por sistemas de selección: una sola columna y sin foto.",
    elegida: "elegida",
    opciones: {
      clasica: { nombre: "Clásica", detalle: "Letra con serifa, nombre centrado, líneas finas" },
      moderna: { nombre: "Moderna", detalle: "Letra sin serifa, línea gruesa y color de acento" },
      compacta: { nombre: "Compacta", detalle: "Más junta, para que entre en una hoja" },
    },
  },
  salida: {
    texto:
      "Cuando termines, seguí con «Ir a postularme» (arriba en la computadora, abajo en el celular). Se abre el sitio del aviso en otra pestaña.",
    sinEnlace: "Este aviso no tiene un enlace seguro (https) para abrir desde acá.",
  },
} as const;
