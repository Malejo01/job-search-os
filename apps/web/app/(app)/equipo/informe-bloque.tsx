import Link from "next/link";
import { contarPorEstado, filtrarPuntos, INFORME_ESTADOS } from "@/lib/equipo-informe";
import { INFORME_REVISION_DATOS, type InformeEstado } from "@/lib/informe-revision-datos";
import { EQUIPO_TEXTOS as T } from "@/lib/textos-equipo";

/**
 * El informe de la revisora (R35-06): cuántos de los puntos están hechos, parciales o para después, y la lista
 * filtrable por estado. Solo enlaces (`?estado=`): sin formularios ni botones. Server Component. Los datos son los
 * del documento de verificación (ID, línea y estado), generados por `scripts/gen-informe-revision-datos.mjs`.
 */
const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));

const LINK =
  "inline-flex min-h-11 items-center rounded-pill border-2 border-line-strong px-3 text-sm text-fg hover:bg-surface-muted aria-[current=true]:border-line-ink aria-[current=true]:font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus";

export function InformeBloque({ filtro }: { filtro: InformeEstado | "todos" }) {
  const all = INFORME_REVISION_DATOS;
  const shown = filtrarPuntos(all, filtro);
  const counts = contarPorEstado(all);
  const hechos = counts.hecho + counts.hecho_diferencia;
  return (
    <section
      aria-labelledby="equipo-informe"
      data-testid="equipo-informe"
      className="flex flex-col gap-3 rounded-card bg-surface p-4"
    >
      <h2 id="equipo-informe" className="text-base font-bold">
        {T.bloques.informe}
      </h2>
      <p className="text-sm text-fg-muted">{fill(T.informe.intro, { total: all.length })}</p>
      <p className="text-sm text-fg" data-testid="equipo-informe-resumen">
        {fill(T.informe.resumen, {
          hechos,
          parciales: counts.parcial,
          despues: counts.despues,
        })}
      </p>
      <nav aria-label={T.informe.filtro}>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          <li>
            <Link
              href="/equipo"
              className={LINK}
              aria-current={filtro === "todos" ? "true" : undefined}
              data-testid="equipo-filtro-todos"
            >
              {T.informe.todos} ({all.length})
            </Link>
          </li>
          {INFORME_ESTADOS.map((estado) => (
            <li key={estado}>
              <Link
                href={`/equipo?estado=${estado}`}
                className={LINK}
                aria-current={filtro === estado ? "true" : undefined}
                data-testid={`equipo-filtro-${estado}`}
              >
                {T.informe.estados[estado]} ({counts[estado]})
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="text-sm text-fg-muted" data-testid="equipo-informe-cuenta">
        {fill(T.informe.cuenta, { n: shown.length, total: all.length })}
      </p>
      {shown.length === 0 ? (
        <p className="text-sm text-fg-muted">{T.informe.vacio}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0" data-testid="equipo-informe-lista">
          {shown.map((p) => (
            <li
              key={p.id}
              data-testid="equipo-punto"
              data-estado={p.estado}
              className="flex min-w-0 flex-col gap-1 border-t border-line py-2 text-sm"
            >
              <span className="break-words text-fg">
                <strong>{p.id}</strong> · {p.linea}
              </span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
                <span>{T.informe.estados[p.estado]}</span>
                {p.ruta ? (
                  <Link
                    href={p.ruta}
                    className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-2 hover:text-link-hover"
                  >
                    {T.informe.verPantalla}
                  </Link>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
