import Link from "next/link";
import { contarPorEstado, filtrarPuntos, INFORME_ESTADOS } from "@/lib/equipo-informe";
import { INFORME_REVISION_DATOS, type InformeEstado } from "@/lib/informe-revision-datos";
import { RECORRIDO_INFORME_TEXTOS as T } from "@/lib/textos-recorrido";

/**
 * «Tu informe» (R35-07): cuántos puntos del informe de revisión quedaron hechos, con una diferencia, parciales o
 * para después de abrir, y la lista de cada estado con un link a la pantalla donde se ve. El filtro vive en la URL
 * (`?estado=`, links, sin JavaScript); sin filtro solo se ven las cuentas. Server Component, solo lectura.
 * Los datos son los del documento de verificación (ID, línea, estado y ruta), generados por
 * `scripts/gen-informe-revision-datos.mjs`.
 */
const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));

const LINK =
  "inline-flex min-h-11 items-center rounded-pill border-2 border-line-strong px-3 text-sm text-fg hover:bg-surface-muted aria-[current=true]:border-line-ink aria-[current=true]:font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus";

/** `null`: sin filtro elegido (solo cuentas). */
export function TuInforme({ filtro }: { filtro: InformeEstado | "todos" | null }) {
  const all = INFORME_REVISION_DATOS;
  const counts = contarPorEstado(all);
  const shown = filtro ? filtrarPuntos(all, filtro) : [];
  return (
    <section
      id="tu-informe"
      aria-labelledby="tu-informe-titulo"
      data-testid="recorrido-tu-informe"
      className="flex flex-col gap-3 rounded-card bg-surface p-4"
    >
      <h2 id="tu-informe-titulo" className="text-heading font-bold">
        {T.titulo}
      </h2>
      <p className="text-sm text-fg-muted">{fill(T.intro, { total: all.length })}</p>
      <p className="text-sm text-fg" data-testid="tu-informe-resumen">
        {fill(T.resumen, {
          hechos: counts.hecho + counts.hecho_diferencia,
          diferencias: counts.hecho_diferencia,
          parciales: counts.parcial,
          despues: counts.despues,
        })}
      </p>
      <nav aria-label={T.filtro}>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          <li>
            <Link
              href="/recorrido?estado=todos#tu-informe"
              className={LINK}
              aria-current={filtro === "todos" ? "true" : undefined}
              data-testid="tu-informe-filtro-todos"
            >
              {T.todos} ({all.length})
            </Link>
          </li>
          {INFORME_ESTADOS.map((estado) => (
            <li key={estado}>
              <Link
                href={`/recorrido?estado=${estado}#tu-informe`}
                className={LINK}
                aria-current={filtro === estado ? "true" : undefined}
                data-testid={`tu-informe-filtro-${estado}`}
              >
                {T.estados[estado]} ({counts[estado]})
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {filtro === null ? (
        <p className="text-sm text-fg-muted">{T.sinFiltro}</p>
      ) : (
        <>
          <p className="text-sm text-fg-muted" data-testid="tu-informe-cuenta">
            {fill(T.cuenta, { n: shown.length, total: all.length })}
          </p>
          {shown.length === 0 ? (
            <p className="text-sm text-fg-muted">{T.vacio}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0" data-testid="tu-informe-lista">
              {shown.map((p) => (
                <li
                  key={p.id}
                  data-testid="tu-informe-punto"
                  data-estado={p.estado}
                  className="flex min-w-0 flex-col gap-1 border-t border-line py-2 text-sm"
                >
                  <span className="break-words text-fg">
                    <strong>{p.id}</strong> · {p.linea}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
                    <span>{T.estados[p.estado]}</span>
                    {p.estado === "hecho_diferencia" ? <span>{T.diferenciaTitulo}</span> : null}
                    {p.ruta ? (
                      <Link
                        href={p.ruta}
                        data-testid="tu-informe-ver"
                        className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-2 hover:text-link-hover"
                      >
                        {T.verPantalla}
                        <span className="sr-only"> {p.id}</span>
                      </Link>
                    ) : (
                      <span>{T.sinPantalla}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
