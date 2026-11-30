"use client";

import { domAnimation, LazyMotion, m, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

/**
 * Pestañas del detalle (R35-01, patrón ARIA de pestañas). Cada pestaña es un link real a
 * `?tab=…`: sin JavaScript navega igual y la página se arma en el servidor con un solo panel.
 * Con JavaScript, el mismo link suma el teclado (flechas, Inicio y Fin) y un cambio de panel suave.
 *
 * Solo se importan tipos de pipeline (el barril no viaja al navegador): a qué pestaña lleva cada
 * tecla lo decide `nextJobTab` en el servidor y llega en `nav`.
 */
export type PestanaDato = {
  id: string;
  href: string;
  label: string;
  /** El número que suma, ya traducido («2 sin confirmar»), o null. */
  numero: string | null;
  /** Tecla → id de la pestaña a la que lleva (ArrowLeft, ArrowRight, Home, End). */
  nav: Readonly<Record<string, string | undefined>>;
};

export function DetallePestanas({
  tabs,
  active,
  nombre,
  children,
}: {
  tabs: readonly PestanaDato[];
  active: string;
  nombre: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const reducir = useReducedMotion();
  const refs = useRef(new Map<string, HTMLAnchorElement>());
  // Sin JavaScript todas las pestañas se alcanzan con Tab; con él (ya hidratado), una sola y las
  // flechas para el resto. Tampoco se anima el primer panel: solo los cambios.
  const hidratado = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const roving = hidratado;

  // «#composicion» (el sello de afinidad): el panel de afinidad llega abierto
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (el instanceof HTMLDetailsElement) el.open = true;
  }, [active]);

  const onKeyDown = (e: KeyboardEvent<HTMLAnchorElement>, tab: PestanaDato) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const destino = tab.nav[e.key];
    if (!destino) return;
    const dato = tabs.find((t) => t.id === destino);
    if (!dato) return;
    e.preventDefault();
    refs.current.get(destino)?.focus();
    router.push(dato.href, { scroll: false });
  };

  return (
    <div className="flex flex-col gap-4" data-testid="detalle-pestanas">
      <nav aria-label={nombre}>
        <div
          role="tablist"
          aria-label={nombre}
          className="flex gap-1 overflow-x-auto border-b-2 border-line"
        >
          {tabs.map((t) => {
            const activa = t.id === active;
            return (
              <Link
                key={t.id}
                id={`tab-${t.id}`}
                href={t.href}
                scroll={false}
                role="tab"
                aria-selected={activa}
                aria-controls={activa ? "panel-detalle" : undefined}
                tabIndex={roving && !activa ? -1 : 0}
                data-testid={`pestana-${t.id}`}
                ref={(el) => {
                  if (el) refs.current.set(t.id, el);
                  else refs.current.delete(t.id);
                }}
                onKeyDown={(e) => onKeyDown(e, t)}
                className={`-mb-0.5 flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center border-b-4 px-2 py-1 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus ${
                  activa
                    ? "border-brand font-bold text-fg"
                    : "border-transparent font-medium text-fg-muted hover:text-fg"
                }`}
              >
                <span className="text-sm">{t.label}</span>
                {t.numero ? (
                  <span className="text-xs text-fg-muted">
                    <span className="sr-only"> · </span>
                    {t.numero}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
      <LazyMotion features={domAnimation}>
        {/* Un cambio de panel suave: solo se desliza (sin opacidad, el contraste no baja a mitad) */}
        <m.div
          key={active}
          id="panel-detalle"
          role="tabpanel"
          aria-labelledby={`tab-${active}`}
          tabIndex={0}
          data-testid={`panel-${active}`}
          initial={!hidratado || reducir ? false : { y: 8 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="flex flex-col gap-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        >
          {children}
        </m.div>
      </LazyMotion>
    </div>
  );
}
