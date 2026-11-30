import { CV_TEMPLATE_IDS, type CvTemplateId } from "@job-search-os/pipeline";
import Link from "next/link";
import { buttonClasses } from "@/components/ui";
import { POSTULARME_TEXTOS as P } from "@/lib/textos-postular";
import { POSTULACION_TEXTOS as T } from "@/lib/textos-rediseno";

/**
 * Elegir la plantilla (R35-05), la versión del CV y descargarla en PDF o DOCX (R34-02). Son enlaces comunes a la ruta
 * de descarga con sesión: no hace falta JavaScript y no hay URL pública (la ruta pide sesión y arma el archivo en el
 * momento). La versión adaptada solo se ofrece si la persona ya guardó una para esta oferta. La plantilla Clásica
 * (la de siempre) va sin parámetro: es la misma dirección que usaba la descarga anterior; las otras llevan
 * `plantilla=`.
 */
export function DescargasVersion({
  jobId,
  hasAdapted,
  plantilla = "clasica",
  plantillaHref,
}: {
  jobId: string;
  /** `null` si la adaptación no está disponible para esta persona: no se menciona. */
  hasAdapted: boolean | null;
  plantilla?: CvTemplateId;
  /** Dirección de la pestaña con otra plantilla elegida (un link común: anda sin JavaScript). */
  plantillaHref?: (id: CvTemplateId) => string;
}) {
  const base = `/jobs/${jobId}/postular/descargar`;
  const plantillaQuery = plantilla === "clasica" ? "" : `plantilla=${plantilla}`;
  const withQuery = (...parts: string[]) => {
    const q = parts.filter(Boolean).join("&");
    return `${base}${q ? `?${q}` : ""}`;
  };
  const row = (testId: string, label: string, version: string) => (
    <div
      className="flex flex-col gap-2 rounded-card border border-line p-3"
      data-testid={testId}
      role="group"
      aria-label={label}
    >
      <p className="font-medium text-fg">{label}</p>
      <div className="flex flex-wrap gap-2">
        <a
          href={withQuery(version, "formato=pdf", plantillaQuery)}
          data-testid={`${testId}-pdf`}
          className={`${buttonClasses({ size: "sm" })} w-fit`}
        >
          {T.descargar.pdf}
        </a>
        <a
          href={withQuery(version, plantillaQuery)}
          data-testid={testId === "descargar-base" ? "descargar-cv-oferta" : `${testId}-docx`}
          className={`${buttonClasses({ size: "sm", variant: "secondary" })} w-fit`}
        >
          {T.descargar.docx}
        </a>
      </div>
    </div>
  );
  return (
    <div className="mt-2 flex flex-col gap-3">
      {plantillaHref ? (
        <div
          role="group"
          aria-labelledby="plantilla-titulo"
          data-testid="plantilla-selector"
          className="flex flex-col gap-2"
        >
          <p id="plantilla-titulo" className="font-medium text-fg">
            {P.plantilla.titulo}
          </p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 sm:flex-row">
            {CV_TEMPLATE_IDS.map((id) => {
              const o = P.plantilla.opciones[id];
              const elegida = id === plantilla;
              return (
                <li key={id} className="sm:flex-1">
                  <Link
                    href={plantillaHref(id)}
                    scroll={false}
                    data-testid={`plantilla-${id}`}
                    aria-current={elegida ? "true" : undefined}
                    className={`flex min-h-11 flex-col rounded-card border-2 p-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus ${
                      elegida ? "border-brand bg-surface-subtle" : "border-line"
                    }`}
                  >
                    <span className="font-semibold text-fg">
                      {o.nombre}
                      {elegida ? (
                        <span className="text-xs font-normal text-fg-muted">
                          {" "}
                          ({P.plantilla.elegida})
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs text-fg-muted">{o.detalle}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-fg-subtle">{P.plantilla.ayuda}</p>
        </div>
      ) : null}
      {row("descargar-base", T.descargar.base, "")}
      {hasAdapted === true
        ? row("descargar-adaptada", T.descargar.adaptada, "version=adaptada")
        : null}
      {hasAdapted === false ? (
        <p className="text-fg-muted" data-testid="descargar-adaptada-vacia">
          {T.descargar.adaptadaSinGuardar}
        </p>
      ) : null}
      <p className="text-xs text-fg-subtle">{T.descargar.nota}</p>
    </div>
  );
}
