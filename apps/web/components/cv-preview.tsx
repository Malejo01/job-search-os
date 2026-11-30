import { cvTemplate, type CvDocument, type CvTemplateId } from "@job-search-os/pipeline";
import type { CSSProperties } from "react";

/** Ancho de la hoja A4 en puntos: la unidad de la vista previa por plantilla. */
const A4_PT = 595.28;
/** `n` puntos de la hoja como longitud proporcional al ancho de la hoja (la hoja es un contenedor). */
const pt = (n: number): string => `calc(${n} * 100cqw / ${A4_PT})`;
const MM_PT = 72 / 25.4;
const BLACK = "#18181b";

/**
 * Vista previa con la plantilla elegida (R35-03): la misma composición que el PDF (`cv-out/template.ts`):
 * fuente, tamaños, espaciado, color de acento, líneas y alineación del encabezado. Todo en puntos de la hoja
 * A4 escalados al ancho disponible, así las líneas se parten casi igual que en el archivo. El HTML sigue
 * siendo semántico (h1, h2, h3, ul) y de una columna; el texto lo escapa React.
 */
function CvTemplatePreview({ doc, template }: { doc: CvDocument; template: CvTemplateId }) {
  const t = cvTemplate(template);
  const family =
    t.family === "serif"
      ? '"Times New Roman", Times, "Liberation Serif", serif'
      : 'Helvetica, Arial, "Liberation Sans", sans-serif';
  const accent = t.accent ? `rgb(${t.accent.join(",")})` : BLACK;
  const line = (rule: "none" | "thin" | "thick"): CSSProperties =>
    rule === "none"
      ? {}
      : {
          borderBottom: `${rule === "thick" ? 1.75 : 0.5}px solid ${t.accent ? accent : BLACK}`,
          paddingBottom: pt(1.5),
        };
  const margin = pt(t.marginMm * MM_PT);
  const inline = t.nameAndHeadlineInline && !!doc.name && !!doc.headline;
  // R35-08: nunca menos de 12 px en pantalla (regla de legibilidad de la R34), aunque la hoja escalada quede
  // más chica que el PDF; el interlineado va como proporción para que acompañe al tamaño real.
  const lead = (size: number, leadPt: number): CSSProperties => ({
    fontSize: `max(12px, ${pt(size)})`,
    lineHeight: String(Math.round((leadPt / size) * 1000) / 1000),
  });
  const hasContact = doc.contact.length > 0;
  const headerRuleOnContact = hasContact;
  return (
    // Región con scroll horizontal en pantallas angostas: enfocable con el teclado (axe scrollable-region-focusable)
    <div
      role="region"
      aria-label="Vista previa del CV"
      tabIndex={0}
      className="overflow-x-auto rounded-card border border-zinc-200 bg-zinc-100 p-2 [color-scheme:light] focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
    >
      {/* El contenedor define el ancho de la hoja: `cqw` de todo lo de adentro sale de acá */}
      <div className="mx-auto min-w-[34rem]" style={{ containerType: "inline-size" }}>
        <article
          data-testid="cv-preview"
          data-plantilla={template}
          lang={doc.lang}
          className="cv-sheet bg-white text-zinc-900"
          style={{
            fontFamily: family,
            padding: margin,
            color: BLACK,
            aspectRatio: "210 / 297",
          }}
        >
          {doc.name ? (
            <h1
              style={{
                ...lead(t.nameSize, t.nameLead),
                fontWeight: 700,
                color: accent,
                textAlign: t.headerAlign,
                marginBottom: pt(t.nameAfter),
                ...(!doc.headline && !hasContact ? line(t.headerRule) : {}),
              }}
            >
              {inline ? `${doc.name} | ${doc.headline}` : doc.name}
            </h1>
          ) : null}
          {doc.headline && !inline ? (
            <p
              style={{
                ...lead(t.headlineSize, t.headlineLead),
                textAlign: t.headerAlign,
                marginBottom: pt(t.headlineAfter),
                ...(!hasContact ? line(t.headerRule) : {}),
              }}
            >
              {doc.headline}
            </p>
          ) : null}
          {hasContact ? (
            <p
              className="break-words"
              style={{
                ...lead(t.contactSize, t.contactLead),
                textAlign: t.headerAlign,
                marginBottom: pt(t.contactAfter),
                ...(headerRuleOnContact ? line(t.headerRule) : {}),
              }}
            >
              {doc.contact.join(" | ")}
            </p>
          ) : null}
          {doc.sections.map((section) => (
            <section key={section.id} aria-labelledby={`cv-${section.id}`}>
              <h2
                id={`cv-${section.id}`}
                style={{
                  ...lead(t.sectionSize, t.sectionLead),
                  fontWeight: 700,
                  color: accent,
                  marginTop: pt(t.sectionBefore),
                  marginBottom: pt(t.sectionAfter),
                  ...line(t.sectionRule),
                }}
              >
                {section.title}
              </h2>
              {section.blocks.map((block, i) => (
                <div key={i}>
                  {block.heading ? (
                    <h3
                      style={{
                        ...lead(t.entrySize, t.entryLead),
                        fontWeight: 700,
                        marginTop: pt(t.entryBefore),
                      }}
                    >
                      {block.heading}
                    </h3>
                  ) : null}
                  {block.detail ? (
                    <p className="break-words" style={lead(t.bodySize, t.bodyLead)}>
                      {block.detail}
                    </p>
                  ) : null}
                  {block.bullets.length > 0 ? (
                    <ul className="list-disc" style={{ paddingLeft: pt(14) }}>
                      {block.bullets.map((b, j) => (
                        <li
                          key={j}
                          className="break-words"
                          style={{ ...lead(t.bodySize, t.bodyLead), marginTop: pt(t.bulletBefore) }}
                        >
                          {b}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}

/**
 * Vista previa del CV (C-25, CVC-2): HTML semántico (h1, h2, h3, ul) de una columna, que es lo que
 * lee un ATS al imprimir a PDF. Todo el texto sale de `CvDocument` y React lo escapa; nada se inyecta
 * como HTML. Server Component.
 *
 * La hoja (`.cv-sheet`) emula una hoja de papel físico tanto en pantalla como al imprimir
 * (@media print): mantiene fondo blanco y texto oscuro fijos en tema claro y oscuro para evitar
 * que al exportar o imprimir en modo oscuro el texto salga blanco sobre papel blanco.
 */
export function CvPreview({ doc, template }: { doc: CvDocument; template?: CvTemplateId }) {
  if (template) return <CvTemplatePreview doc={doc} template={template} />;
  return (
    <article
      data-testid="cv-preview"
      lang={doc.lang}
      className="cv-sheet rounded-card border border-zinc-200 bg-white p-4 text-zinc-900 sm:p-6 [color-scheme:light]"
    >
      <h1 className="text-2xl font-bold text-zinc-900">{doc.name}</h1>
      {doc.headline ? <p className="text-base text-zinc-900">{doc.headline}</p> : null}
      {doc.contact.length > 0 ? (
        <p className="mt-1 break-words text-sm text-zinc-800">{doc.contact.join(" | ")}</p>
      ) : null}
      {doc.sections.map((section) => (
        <section key={section.id} aria-labelledby={`cv-${section.id}`} className="mt-4">
          <h2
            id={`cv-${section.id}`}
            className="border-b border-zinc-300 pb-0.5 text-lg font-semibold text-zinc-900"
          >
            {section.title}
          </h2>
          {section.blocks.map((block, i) => (
            <div key={i} className="mt-2">
              {block.heading ? (
                <h3 className="text-base font-semibold text-zinc-900">{block.heading}</h3>
              ) : null}
              {block.detail ? (
                <p className="text-sm break-words text-zinc-800">{block.detail}</p>
              ) : null}
              {block.bullets.length > 0 ? (
                <ul className="mt-1 list-disc pl-5 text-sm text-zinc-900">
                  {block.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
      ))}
    </article>
  );
}
