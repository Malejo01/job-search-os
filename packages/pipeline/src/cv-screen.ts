/**
 * Estado de la pantalla «Tu CV» (R33-01, C-01, C-02, C-04). Puro: recibe el CV ya armado con lo que la
 * persona confirmó y decide en cuál de los tres estados está y qué falta. Un borrador sin confirmar no es
 * un dato: no cambia el estado, solo muestra el aviso «Tenés un borrador sin confirmar».
 *  - `empty`: nada cargado, solo los dos caminos («Tengo CV» / «No tengo CV»). El inglés del alta (obligatorio)
 *    no cuenta como cargado (R35-03).
 *  - `partial`: algo cargado, «Seguir armando mi CV» y cada faltante con su botón.
 *  - `complete`: están las cinco secciones; diagnóstico y descarga.
 * Los links (LinkedIn, portfolio) son opcionales y nunca bloquean. La web traduce los códigos a textos.
 */
import { cvDiagnosisLevel, type CvDiagnosisLevel } from "./cv-diagnosis";
import type { CvDocument } from "./cv-out/model";

export type CvScreenState = "empty" | "partial" | "complete";
export type CvPendingKey = "summary" | "experience" | "education" | "skills" | "languages";

/** Orden en que se listan los faltantes. */
export const CV_PENDING_ORDER: readonly CvPendingKey[] = [
  "summary",
  "experience",
  "education",
  "skills",
  "languages",
];

export type CvScreenInput = Pick<CvDocument, "sections" | "missing">;

export interface CvScreen {
  state: CvScreenState;
  /** Lo que falta para un CV completo, en `CV_PENDING_ORDER`. Vacío si está completo. */
  pending: CvPendingKey[];
  /** Solo sin nada cargado se muestra la puerta con los dos caminos. */
  showDoor: boolean;
  /** «Tenés un borrador sin confirmar. [Retomarlo]». */
  showDraftNotice: boolean;
}

/** Secciones que satisfacen cada ítem. Proyectos valen como experiencia (quien recién empieza). */
const SATISFIED_BY: Record<CvPendingKey, readonly string[]> = {
  summary: ["summary"],
  experience: ["experience", "projects"],
  education: ["education"],
  skills: ["skills"],
  languages: ["languages"],
};

export function cvScreen(
  doc: CvScreenInput | null | undefined,
  opts: { hasDraft?: boolean } = {},
): CvScreen {
  const filled = new Set<string>(
    (doc?.sections ?? []).filter((s) => s.blocks.length > 0).map((s) => s.id),
  );
  const pending = CV_PENDING_ORDER.filter((k) => !SATISFIED_BY[k].some((id) => filled.has(id)));
  // R35-03: el inglés se carga obligatoriamente en el alta, así que no cuenta como «algo cargado»
  // para decidir el estado y la puerta. Sigue contando para completar el CV (no figura como pendiente).
  // Sin migración no se distingue de dónde vino el dato: un CV con solo el inglés sigue en la puerta.
  const loaded = [...filled].filter((id) => id !== "languages");
  const state: CvScreenState =
    loaded.length === 0 ? "empty" : pending.length === 0 ? "complete" : "partial";
  return {
    state,
    pending,
    showDoor: state === "empty",
    showDraftNotice: opts.hasDraft === true,
  };
}

/** Secciones plegables del editor de «Tu CV» (R35-03), en orden. La web les pone el texto. */
export const CV_EDITOR_SECTIONS = [
  "contact",
  "summary",
  "experience",
  "education",
  "skills",
  "languages",
  "extras",
  "links",
] as const;
export type CvEditorSectionId = (typeof CV_EDITOR_SECTIONS)[number];
/** «Completa», «Falta algo» y «Vacía». */
export type CvSectionStatus = "complete" | "partial" | "empty";

export type CvSectionStatusInput = Pick<CvDocument, "name" | "contact" | "sections" | "missing">;

/**
 * Estado de cada sección del editor (R35-03). Puro y determinista. «Falta algo» = hay algo pero no alcanza:
 * datos sin contacto (o al revés) y cargos sin ninguna viñeta. Certificaciones y proyectos son opcionales:
 * «Vacía» ahí no es un pendiente del CV.
 */
export function cvSectionStatuses(
  doc: CvSectionStatusInput,
): { id: CvEditorSectionId; status: CvSectionStatus }[] {
  const blocksOf = (...ids: string[]) =>
    doc.sections.filter((s) => ids.includes(s.id)).flatMap((s) => s.blocks);
  const filled = (...ids: string[]) => blocksOf(...ids).length > 0;
  const simple = (...ids: string[]): CvSectionStatus => (filled(...ids) ? "complete" : "empty");

  const hasName = doc.name.trim() !== "";
  const hasContact = doc.contact.length > 0;
  const contact: CvSectionStatus =
    hasName && hasContact ? "complete" : hasName || hasContact ? "partial" : "empty";

  const jobs = blocksOf("experience");
  const experience: CvSectionStatus =
    jobs.length === 0 ? "empty" : jobs.every((b) => b.bullets.length > 0) ? "complete" : "partial";

  const byId: Record<CvEditorSectionId, CvSectionStatus> = {
    contact,
    summary: simple("summary"),
    experience,
    education: simple("education"),
    skills: simple("skills"),
    languages: simple("languages"),
    extras: simple("certifications", "projects"),
    links: doc.missing.includes("links") ? "empty" : "complete",
  };
  return CV_EDITOR_SECTIONS.map((id) => ({ id, status: byId[id] }));
}

/** Nota de la franja del diagnóstico: promedio entero de los ítems con puntaje, y su nivel. */
export function cvOverall(
  items: readonly { status: string; score: number | null }[],
): { score: number; level: CvDiagnosisLevel; counted: number } | null {
  const scores = items.flatMap((i) =>
    i.status === "scored" && typeof i.score === "number" && Number.isFinite(i.score)
      ? [i.score]
      : [],
  );
  if (scores.length === 0) return null;
  const score = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  return { score, level: cvDiagnosisLevel(score), counted: scores.length };
}
