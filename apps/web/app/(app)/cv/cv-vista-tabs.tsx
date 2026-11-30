"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";

export interface CvVistaTab {
  id: string;
  label: string;
  href: string;
}

/**
 * Pestañas Editar · Ver · Descargar de «Tu CV» en el celular (R35-03). Patrón ARIA de pestañas sobre links:
 * sin JavaScript cada pestaña es un link a `?vista=…` y la página se arma en el servidor; con JavaScript se
 * suman las flechas del teclado (izquierda, derecha, inicio y fin) que mueven el foco y abren la vista.
 */
export function CvVistaTabs({
  tabs,
  active,
  label,
}: {
  tabs: readonly CvVistaTab[];
  active: string;
  label: string;
}) {
  const router = useRouter();
  const refs = useRef<(HTMLAnchorElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : e.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    refs.current[next]?.focus();
    router.push(tabs[next]!.href, { scroll: false });
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      data-testid="cv-vista-tabs"
      className="no-print flex flex-wrap gap-1 rounded-card border border-line p-1 lg:hidden"
    >
      {tabs.map((t, i) => {
        const selected = t.id === active;
        return (
          <Link
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            href={t.href}
            scroll={false}
            role="tab"
            id={`cv-tab-${t.id}`}
            aria-selected={selected}
            aria-controls={`cv-panel-${t.id}`}
            data-testid={`cv-tab-${t.id}`}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-control px-3 text-sm font-semibold underline-offset-4 ${
              selected
                ? "border-2 border-line-ink bg-surface-muted text-fg underline"
                : "border-2 border-transparent text-fg-muted hover:bg-surface-muted"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
