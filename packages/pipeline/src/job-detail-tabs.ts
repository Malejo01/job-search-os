/**
 * Pestañas del detalle de una oferta (R35-01). Puro: decide qué pestaña está activa, qué número
 * suma cada una y qué bloques lleva. Devuelve códigos y números, no palabras: la web traduce con
 * `apps/web/lib/textos-detalle-oferta.ts`. La pestaña vive en la URL (`?tab=`) y falla cerrado:
 * cualquier valor desconocido cae en Resumen.
 */

export const JOB_TABS = ["resumen", "requisitos", "habilidades", "postularme"] as const;
export type JobTab = (typeof JOB_TABS)[number];
export const DEFAULT_JOB_TAB: JobTab = "resumen";

/** Valor crudo de `?tab=` → pestaña. Solo coincide el texto exacto; todo lo demás es Resumen. */
export function parseJobTab(raw: string | undefined): JobTab {
  return JOB_TABS.find((t) => t === raw) ?? DEFAULT_JOB_TAB;
}

/** Lo que suma una pestaña: cuántos faltan, o que la oferta todavía no se evaluó. `null`: nada. */
export type JobTabCount =
  | { kind: "sin_confirmar"; n: number }
  | { kind: "sin_cargar"; n: number }
  | { kind: "sin_evaluar" }
  | null;

export type JobTabCountsInput = {
  evaluated: boolean;
  /** Filas de la tabla de requisitos en «Sin confirmar» (sin las skills que el aviso solo nombra). */
  requisitosSinConfirmar: number;
  /** Habilidades del puesto sin nivel cargado (antes de evaluar: las que el aviso menciona). */
  habilidadesSinCargar: number;
};

/** Entero no negativo; NaN, infinitos y negativos valen 0 (falla cerrado: no se inventa un número). */
function count(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

export function jobTabCounts(input: JobTabCountsInput): Record<JobTab, JobTabCount> {
  const sinConfirmar = count(input.requisitosSinConfirmar);
  const sinCargar = count(input.habilidadesSinCargar);
  return {
    resumen: null,
    requisitos: !input.evaluated
      ? { kind: "sin_evaluar" }
      : sinConfirmar > 0
        ? { kind: "sin_confirmar", n: sinConfirmar }
        : null,
    habilidades: sinCargar > 0 ? { kind: "sin_cargar", n: sinCargar } : null,
    postularme: null,
  };
}

/** Bloques del detalle. Cada bloque de la página anterior queda en exactamente una pestaña. */
export type JobBlock =
  | "datos_aviso"
  | "pocas_palabras"
  | "condiciones"
  | "antes_de_evaluar"
  | "como_encaja"
  | "repetido"
  | "cruce_encaje"
  | "ayuda_puntaje"
  | "que_vas_a_hacer"
  | "transparencia"
  | "posible_duplicado"
  | "fuentes"
  | "descripcion"
  | "tabla_requisitos"
  | "que_buscan"
  | "afinidad"
  | "como_se_calculo"
  | "valoracion"
  | "habilidades"
  | "preparar";

/** Siempre debajo del panel activo, sea cual sea la pestaña. */
export const JOB_COMMON_BLOCKS = ["estado", "atribucion", "correccion"] as const;

type BlockRule = { block: JobBlock; when: "siempre" | "evaluada" | "sin_evaluar" };

export const JOB_TAB_BLOCKS: Record<JobTab, readonly BlockRule[]> = {
  resumen: [
    { block: "datos_aviso", when: "siempre" },
    { block: "pocas_palabras", when: "siempre" },
    { block: "condiciones", when: "siempre" },
    { block: "antes_de_evaluar", when: "sin_evaluar" },
    { block: "como_encaja", when: "evaluada" },
    { block: "repetido", when: "evaluada" },
    { block: "cruce_encaje", when: "evaluada" },
    { block: "ayuda_puntaje", when: "evaluada" },
    // La aclaración fija del puntaje se lee siempre junto al veredicto (regla 5 del plan R30)
    { block: "afinidad", when: "evaluada" },
    { block: "que_vas_a_hacer", when: "siempre" },
    { block: "que_buscan", when: "siempre" },
    { block: "transparencia", when: "siempre" },
    { block: "posible_duplicado", when: "siempre" },
    { block: "fuentes", when: "siempre" },
    { block: "descripcion", when: "siempre" },
  ],
  requisitos: [
    { block: "antes_de_evaluar", when: "sin_evaluar" },
    { block: "tabla_requisitos", when: "evaluada" },
    { block: "como_se_calculo", when: "evaluada" },
    { block: "valoracion", when: "evaluada" },
  ],
  habilidades: [{ block: "habilidades", when: "siempre" }],
  postularme: [{ block: "preparar", when: "siempre" }],
};

export function jobTabBlocks(tab: JobTab, ctx: { evaluated: boolean }): JobBlock[] {
  return JOB_TAB_BLOCKS[tab]
    .filter((r) => r.when === "siempre" || (r.when === "evaluada") === ctx.evaluated)
    .map((r) => r.block);
}

/** Teclado del patrón ARIA de pestañas: flechas (dan la vuelta), Inicio y Fin. Otra tecla: null. */
export function nextJobTab(current: JobTab, key: string): JobTab | null {
  const i = JOB_TABS.indexOf(current);
  const last = JOB_TABS.length - 1;
  switch (key) {
    case "ArrowRight":
      return JOB_TABS[i === last ? 0 : i + 1] ?? null;
    case "ArrowLeft":
      return JOB_TABS[i === 0 ? last : i - 1] ?? null;
    case "Home":
      return JOB_TABS[0];
    case "End":
      return JOB_TABS[last] ?? null;
    default:
      return null;
  }
}
