import Link from "next/link";
import { RECORRIDO_TAREAS_TEXTOS as T } from "@/lib/textos-recorrido";

/**
 * Tareas nuevas para la revisora (R35-07): seis cosas para probar en esta vuelta, en el orden del plan. Lista
 * numerada con un link a la pantalla de cada una. Server Component, sin estado.
 */
export function TareasNuevas() {
  return (
    <section
      aria-labelledby="tareas-nuevas-titulo"
      data-testid="recorrido-tareas"
      className="flex flex-col gap-3 rounded-card bg-surface p-4"
    >
      <h2 id="tareas-nuevas-titulo" className="text-heading font-bold">
        {T.titulo}
      </h2>
      <p className="text-sm text-fg-muted">{T.intro}</p>
      <ol className="m-0 flex list-decimal flex-col gap-3 pl-5">
        {T.items.map((t) => (
          <li key={t.id} data-testid={`recorrido-tarea-${t.id}`} className="text-sm text-fg">
            <span className="break-words">{t.texto}</span>
            {t.links.length > 0 ? (
              <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {t.links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-2 hover:text-link-hover"
                  >
                    {l.label}
                  </Link>
                ))}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
