import {
  CV_EDITOR_SECTIONS,
  cvOverall,
  cvSectionStatuses,
  diagnoseCv,
  type CvDocument,
  type CvEditorSectionId,
  type CvSectionStatus,
  type CvTemplateId,
  CV_TEMPLATE_IDS,
  type KeywordMarket,
} from "@job-search-os/pipeline";
import Link from "next/link";
import { CvPreview } from "@/components/cv-preview";
import { CvDescargas } from "@/components/cv-download-button";
import { CvOpciones } from "@/components/cv-opciones";
import { Badge, buttonClasses, cardClasses } from "@/components/ui";
import type { CvLinkKey } from "@/lib/cv-options-query";
import type { CvOptions } from "@/lib/cv-source";
import { pendingHref } from "@/lib/cv-tu-cv";
import { CV_EDITOR_TEXTOS } from "@/lib/textos-cv-editor";
import { CV_CALIDAD_TEXTOS, CV_LEVEL_WORDS } from "@/lib/textos-rediseno";
import { CvVistaTabs } from "./cv-vista-tabs";

export const CV_VISTAS = ["editar", "ver", "descargar"] as const;
export type CvVista = (typeof CV_VISTAS)[number];

/** Valor crudo de `?vista=`: lo desconocido cae en «Editar» (falla cerrado). */
export function parseCvVista(raw: string | undefined): CvVista {
  return (CV_VISTAS as readonly string[]).includes(raw ?? "") ? (raw as CvVista) : "editar";
}

/** Valor crudo de `?seccion=`: solo un id conocido; lo demás es «sin elegir». */
export function parseCvSeccion(raw: string | undefined): CvEditorSectionId | null {
  return (CV_EDITOR_SECTIONS as readonly string[]).includes(raw ?? "")
    ? (raw as CvEditorSectionId)
    : null;
}

const T = CV_EDITOR_TEXTOS;

const STATUS_TONE: Record<CvSectionStatus, "success" | "warning" | "neutral"> = {
  complete: "success",
  partial: "warning",
  empty: "neutral",
};

/** Los pendientes que no se leen del CV: a dónde se edita cada sección. */
function editHref(id: Exclude<CvEditorSectionId, "links">, chatVisible: boolean): string | null {
  switch (id) {
    case "contact":
      return "/settings/perfil";
    case "summary":
      return pendingHref("summary", { chatVisible });
    case "experience":
      return "/settings/historial?tipo=trabajo#nueva-organization";
    case "education":
      return "/settings/historial?tipo=educacion#nueva-organization";
    case "skills":
      return "/settings/skills#agregar-skill";
    case "languages":
      return "/settings/skills#ingles-cefr";
    case "extras":
      return "/settings/historial";
  }
}

const SECTION_DOC_IDS: Record<Exclude<CvEditorSectionId, "contact" | "links">, string[]> = {
  summary: ["summary"],
  experience: ["experience"],
  education: ["education"],
  skills: ["skills"],
  languages: ["languages"],
  extras: ["certifications", "projects"],
};

/** Lo que la persona cargó en la sección, tal como saldrá en el CV. */
function SectionBody({ id, doc }: { id: Exclude<CvEditorSectionId, "links">; doc: CvDocument }) {
  if (id === "contact") {
    return (
      <div className="flex flex-col gap-1 text-sm text-fg">
        {doc.name ? <p className="font-semibold">{doc.name}</p> : null}
        {doc.headline ? <p>{doc.headline}</p> : null}
        {doc.contact.length > 0 ? (
          <p className="break-words text-fg-muted">{doc.contact.join(" | ")}</p>
        ) : null}
      </div>
    );
  }
  const blocks = doc.sections
    .filter((s) => SECTION_DOC_IDS[id].includes(s.id))
    .flatMap((s) => s.blocks);
  if (blocks.length === 0) return <p className="text-sm text-fg-muted">{T.secciones.vacio[id]}</p>;
  return (
    <ul className="flex flex-col gap-2 text-sm text-fg">
      {blocks.map((b, i) => (
        <li key={i} className="flex flex-col gap-0.5">
          {b.heading ? <span className="font-semibold">{b.heading}</span> : null}
          {b.detail ? <span className="break-words text-fg-muted">{b.detail}</span> : null}
          {id === "experience" && b.bullets.length === 0 ? (
            <span className="font-semibold text-fg">{T.secciones.sinVinetas}</span>
          ) : null}
          {b.bullets.length > 0 ? (
            <span className="text-fg-muted">
              {b.bullets.length === 1 ? "1 viñeta" : `${b.bullets.length} viñetas`}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Franja de arriba: «En camino · 6/10» y «Ver qué falta» (dos líneas como mucho). */
export function CvFranja({
  doc,
  keywordMarket,
}: {
  doc: CvDocument;
  keywordMarket: KeywordMarket | null;
}) {
  const items = diagnoseCv(doc, { keywords: keywordMarket });
  const overall = cvOverall(items);
  const D = CV_CALIDAD_TEXTOS.diagnostico;
  const weak = items.flatMap((i) =>
    i.status === "scored" && i.level !== "good"
      ? [{ id: i.id, score: i.score, advice: i.advice }]
      : [],
  );
  return (
    <section
      aria-label={T.franja.etiqueta}
      data-testid="cv-franja"
      className={cardClasses({ padding: "md", className: "no-print flex flex-col gap-2" })}
    >
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg">
        <span className="text-fg-muted">{T.franja.etiqueta}</span>
        <strong data-testid="cv-franja-nota" className="text-base text-fg">
          {overall ? `${CV_LEVEL_WORDS[overall.level]} · ${overall.score}/10` : T.franja.sinPuntaje}
        </strong>
      </p>
      <details data-testid="cv-franja-detalle" className="text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-link underline underline-offset-2">
          {T.franja.verQueFalta}
        </summary>
        <div className="flex flex-col gap-2 pb-2">
          {weak.length === 0 ? (
            <p className="text-fg-muted">{T.franja.nadaQueFalte}</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {weak.map((w) => (
                <li key={w.id} className="text-fg">
                  <strong>{D.labels[w.id]}</strong> · {w.score}/10
                  <span className="block text-fg-muted">{w.advice}</span>
                </li>
              ))}
            </ul>
          )}
          <a
            href="#cv-diagnostico"
            className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-2"
          >
            {T.franja.completoLink}
          </a>
        </div>
      </details>
    </section>
  );
}

export interface CvEditorProps {
  doc: CvDocument;
  opts: CvOptions;
  links: Partial<Record<CvLinkKey | "otroEtiqueta" | "telefono", string>>;
  template: CvTemplateId;
  vista: CvVista;
  seccion: CvEditorSectionId | null;
  chatVisible: boolean;
  /** Consulta de las opciones (`lang=…&email=…`) más `plantilla=`: la de la vista previa y las descargas. */
  downloadQuery: string;
  warnings: Parameters<typeof CvDescargas>[0]["warnings"];
  completeHref: string;
  /** Los parámetros de la URL de hoy, para armar los links de plantilla y de pestañas sin perderlos. */
  params: readonly (readonly [string, string])[];
}

/** `?…` con los parámetros de hoy y los cambios pedidos. */
function hrefWith(
  params: readonly (readonly [string, string])[],
  changes: Record<string, string>,
): string {
  const sp = new URLSearchParams(params.map(([k, v]) => [k, v]));
  for (const [k, v] of Object.entries(changes)) sp.set(k, v);
  return `?${sp.toString()}`;
}

/**
 * «Tu CV» como editor con vista previa (R35-03). Server Component. A partir de 1024 px, dos columnas: a la
 * izquierda las secciones plegables (una abierta por vez, `<details name>`), a la derecha, fija, la vista previa
 * con la plantilla, el idioma y las descargas. En el celular, pestañas Editar · Ver · Descargar en la URL
 * (`?vista=`), que sin JavaScript son links. La vista previa y las descargas leen la misma plantilla.
 */
export function CvEditor({
  doc,
  opts,
  links,
  template,
  vista,
  seccion,
  chatVisible,
  downloadQuery,
  warnings,
  completeHref,
  params,
}: CvEditorProps) {
  const statuses = cvSectionStatuses(doc);
  // Sin `?seccion=`, abre la primera obligatoria que no está completa; si todas están, ninguna
  const firstOpen =
    seccion ??
    statuses.find(
      (s) => s.status !== "complete" && s.id !== "extras" && s.id !== "links" && s.id !== "contact",
    )?.id ??
    null;
  const tabs = CV_VISTAS.map((id) => ({
    id,
    label: T.tabs[id],
    href: hrefWith(params, { vista: id }),
  }));
  const only = (v: CvVista) => (vista === v ? "" : "hidden lg:block");
  const chosen = T.vista.plantillas[template];

  return (
    <div className="flex flex-col gap-4" data-testid="cv-editor">
      <CvVistaTabs tabs={tabs} active={vista} label={T.tabs.etiqueta} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        <section
          id="cv-panel-editar"
          role="tabpanel"
          aria-labelledby="cv-tab-editar"
          data-testid="cv-secciones"
          className={`no-print flex min-w-0 flex-col gap-2 ${only("editar")}`}
        >
          <h2 className="text-base font-bold text-fg">{T.secciones.titulo}</h2>
          <p className="text-sm text-fg-muted">{T.secciones.ayuda}</p>
          {statuses.map(({ id, status }) => {
            const href = id === "links" ? null : editHref(id, chatVisible);
            return (
              <details
                key={id}
                name="cv-seccion"
                open={firstOpen === id}
                data-testid={`cv-sec-${id}`}
                className={cardClasses({ padding: "md", className: "flex flex-col" })}
              >
                <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold text-fg">
                  <span>{T.secciones.nombres[id]}</span>
                  <Badge tone={STATUS_TONE[status]} data-testid={`cv-sec-${id}-estado`}>
                    {T.secciones.estados[status]}
                  </Badge>
                </summary>
                <div className="flex flex-col gap-3 pt-2">
                  {id === "links" ? (
                    <CvOpciones opts={opts} links={links} part="links" />
                  ) : (
                    <>
                      <SectionBody id={id} doc={doc} />
                      {href ? (
                        <Link
                          href={href}
                          className={buttonClasses({
                            variant: "secondary",
                            className: "self-start",
                          })}
                        >
                          {T.secciones.editar[id]}
                        </Link>
                      ) : null}
                    </>
                  )}
                </div>
              </details>
            );
          })}
        </section>

        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
          <section
            id="cv-panel-ver"
            role="tabpanel"
            aria-labelledby="cv-tab-ver"
            className={`no-print flex flex-col gap-3 ${only("ver")}`}
          >
            <nav aria-label={T.vista.plantilla} data-testid="cv-plantillas">
              <p className="text-sm font-bold text-fg">{T.vista.plantilla}</p>
              <ul className="mt-1 grid gap-2 sm:grid-cols-3">
                {CV_TEMPLATE_IDS.map((id) => {
                  const selected = id === template;
                  return (
                    <li key={id}>
                      <Link
                        href={hrefWith(params, { plantilla: id })}
                        scroll={false}
                        aria-current={selected ? "true" : undefined}
                        data-testid={`cv-plantilla-${id}`}
                        className={cardClasses({
                          padding: "md",
                          selected,
                          className: "flex h-full min-h-11 flex-col gap-0.5",
                        })}
                      >
                        <span className="text-sm font-bold text-fg">
                          {T.vista.plantillas[id].nombre}
                          {selected ? " (elegida)" : ""}
                        </span>
                        <span className="text-sm text-fg-muted">
                          {T.vista.plantillas[id].texto}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-sm text-fg-muted">{T.vista.legible}</p>
            </nav>
            <CvOpciones opts={opts} links={links} part="options" />
          </section>

          <section
            id="cv-panel-descargar"
            role="tabpanel"
            aria-labelledby="cv-tab-descargar"
            className={`no-print flex flex-col gap-2 ${only("descargar")}`}
          >
            <p className="text-sm text-fg-muted" data-testid="cv-plantilla-elegida">
              {T.vista.plantillaElegida}: <strong className="text-fg">{chosen.nombre}</strong>.{" "}
              <Link
                href={hrefWith(params, { vista: "ver" })}
                scroll={false}
                className="font-semibold text-link underline underline-offset-2 lg:hidden"
              >
                {T.vista.cambiar}
              </Link>
            </p>
            {/* R33-08: DOCX y PDF reales; antes de bajar avisa si el CV está incompleto (C-46) */}
            <CvDescargas query={downloadQuery} warnings={warnings} completeHref={completeHref} />
            <Link href="/settings/historial" className={buttonClasses({ variant: "ghost" })}>
              Editar mi historial
            </Link>
          </section>

          <section aria-label={T.vista.titulo} className={only("ver")}>
            <h2 className="no-print mb-1 text-base font-bold text-fg">{T.vista.titulo}</h2>
            <p className="no-print mb-2 text-sm text-fg-muted">{T.vista.ayuda}</p>
            <CvPreview doc={doc} template={template} />
          </section>
        </div>
      </div>
    </div>
  );
}
