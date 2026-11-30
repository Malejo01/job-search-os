/**
 * Plantillas del CV (R35-02, ADR-050): tres formas de presentar el mismo `CvDocument`, para el PDF y el DOCX.
 * Las tres son de una sola columna, con texto real, orden de lectura natural, títulos de sección estándar y
 * fuentes estándar (nada incrustado, sin foto): lo que cambia es la tipografía, el espacio y los adornos,
 * nunca el contenido ni su orden. El cuerpo del texto es siempre negro; el color solo puede ir en el nombre y
 * en los títulos. Puro: sin I/O.
 */

export const CV_TEMPLATE_IDS = ["clasica", "moderna", "compacta"] as const;
export type CvTemplateId = (typeof CV_TEMPLATE_IDS)[number];

/** Color RGB con canales de 0 a 255. */
export type CvRgb = readonly [number, number, number];

export type CvRule = "none" | "thin" | "thick";

export interface CvTemplate {
  id: CvTemplateId;
  /** `serif` = Times (Times New Roman en el DOCX); `sans` = Helvetica (Calibri en el DOCX). */
  family: "serif" | "sans";
  /** Margen de la hoja A4 en milímetros (entre 18 y 22). */
  marginMm: number;
  /** Nombre, titular y contacto: `center` o `left`. */
  headerAlign: "left" | "center";
  /** Nombre y puesto en una sola línea («Nombre | Puesto»). */
  nameAndHeadlineInline: boolean;
  nameSize: number;
  nameLead: number;
  nameAfter: number;
  headlineSize: number;
  headlineLead: number;
  headlineAfter: number;
  contactSize: number;
  contactLead: number;
  contactAfter: number;
  /** Línea bajo el bloque del nombre. */
  headerRule: CvRule;
  /** Cuerpo: entre 10 y 11 pt. */
  bodySize: number;
  bodyLead: number;
  sectionSize: number;
  sectionLead: number;
  sectionBefore: number;
  sectionAfter: number;
  /** Línea bajo cada título de sección. */
  sectionRule: CvRule;
  entrySize: number;
  entryLead: number;
  entryBefore: number;
  bulletBefore: number;
  /** Color del nombre, de los títulos y de las líneas; `null` = todo negro. Nunca el cuerpo. */
  accent: CvRgb | null;
}

const CLASICA: CvTemplate = {
  id: "clasica",
  family: "serif",
  marginMm: 20,
  headerAlign: "center",
  nameAndHeadlineInline: false,
  nameSize: 20,
  nameLead: 24,
  nameAfter: 2,
  headlineSize: 12,
  headlineLead: 15,
  headlineAfter: 2,
  contactSize: 10.5,
  contactLead: 13.5,
  contactAfter: 4,
  headerRule: "none",
  bodySize: 11,
  bodyLead: 14,
  sectionSize: 12.5,
  sectionLead: 16,
  sectionBefore: 12,
  sectionAfter: 5,
  sectionRule: "thin",
  entrySize: 11,
  entryLead: 14,
  entryBefore: 5,
  bulletBefore: 1,
  accent: null,
};

const MODERNA: CvTemplate = {
  id: "moderna",
  family: "sans",
  marginMm: 20,
  headerAlign: "left",
  nameAndHeadlineInline: false,
  nameSize: 22,
  nameLead: 26,
  nameAfter: 2,
  headlineSize: 12,
  headlineLead: 15,
  headlineAfter: 2,
  contactSize: 10,
  contactLead: 13,
  contactAfter: 6,
  headerRule: "thick",
  bodySize: 10.5,
  bodyLead: 13.5,
  sectionSize: 12.5,
  sectionLead: 16,
  sectionBefore: 13,
  sectionAfter: 3,
  sectionRule: "none",
  entrySize: 11,
  entryLead: 14,
  entryBefore: 5,
  bulletBefore: 1,
  accent: [31, 56, 100],
};

const COMPACTA: CvTemplate = {
  id: "compacta",
  family: "sans",
  marginMm: 18,
  headerAlign: "left",
  nameAndHeadlineInline: true,
  nameSize: 14,
  nameLead: 17,
  nameAfter: 1,
  headlineSize: 10,
  headlineLead: 12,
  headlineAfter: 0,
  contactSize: 10,
  contactLead: 12,
  contactAfter: 2,
  headerRule: "none",
  bodySize: 10,
  bodyLead: 12,
  sectionSize: 11,
  sectionLead: 13,
  sectionBefore: 7,
  sectionAfter: 3,
  sectionRule: "thin",
  entrySize: 10,
  entryLead: 12,
  entryBefore: 3,
  bulletBefore: 0.5,
  accent: null,
};

const TEMPLATES: Readonly<Record<CvTemplateId, CvTemplate>> = {
  clasica: CLASICA,
  moderna: MODERNA,
  compacta: COMPACTA,
};

/** La plantilla por id. */
export function cvTemplate(id: CvTemplateId): CvTemplate {
  return TEMPLATES[id];
}

/** Valor crudo (parámetro de la URL) a plantilla: lo desconocido cae en Clásica (falla cerrado). */
export function parseCvTemplate(raw: unknown): CvTemplateId {
  return typeof raw === "string" && (CV_TEMPLATE_IDS as readonly string[]).includes(raw)
    ? (raw as CvTemplateId)
    : "clasica";
}
