"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Encabezado fijo del detalle (R35-01). Se queda arriba al scrollear y se compacta a una línea:
 * lo de adentro (server) marca lo que sobra con `group-data-[compacto=true]:hidden`. Sin
 * JavaScript queda la versión completa. Un solo juego de botones (no se duplican): compactar es
 * solo CSS, así que «Ir a postularme» y «Guardar» nunca cambian de instancia.
 *
 * La barra de arriba de la app (computadora) también es fija: se mide su alto para quedar justo
 * debajo. En el celular esa barra no se muestra en el detalle y el alto es 0.
 */
export function EncabezadoFijo({ children }: { children: ReactNode }) {
  const centinela = useRef<HTMLDivElement>(null);
  const [compacto, setCompacto] = useState(false);
  const [arriba, setArriba] = useState<number | null>(null);

  useLayoutEffect(() => {
    const medir = () => {
      const barra = document.querySelector("body header");
      const fija = barra && getComputedStyle(barra).position === "sticky";
      setArriba(fija ? Math.round(barra.getBoundingClientRect().height) : 0);
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  useEffect(() => {
    const el = centinela.current;
    if (!el || arriba === null || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([entry]) => setCompacto(!entry?.isIntersecting), {
      rootMargin: `-${arriba}px 0px 0px 0px`,
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [arriba]);

  return (
    <>
      <div ref={centinela} aria-hidden="true" className="h-px" />
      <div
        data-testid="detalle-encabezado"
        data-compacto={compacto ? "true" : "false"}
        style={arriba === null ? undefined : { top: arriba }}
        className="group sticky top-0 z-10 -mx-4 border-b-2 border-line bg-surface px-4 py-3 sm:top-14 sm:mx-0 sm:rounded-card sm:border-2 sm:px-5"
      >
        {children}
      </div>
    </>
  );
}
