"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Encabezado fijo del detalle (R35-01). Se queda arriba al scrollear y se compacta a una línea:
 * lo de adentro (server) marca lo que sobra con `group-data-[compacto=true]:hidden`. Sin
 * JavaScript queda la versión completa. Un solo juego de botones (no se duplican): compactar es
 * solo CSS, así que «Ir a postularme» y «Guardar» nunca cambian de instancia.
 *
 * La barra de arriba de la app (computadora) también es fija: se mide su alto para quedar justo
 * debajo. En el celular esa barra no se muestra en el detalle, o no es fija, y el alto es 0.
 *
 * Al compactarse, un relleno debajo ocupa el alto que se achicó. Así la página no se acorta: sin
 * él, en un detalle corto el navegador sube el scroll, el centinela vuelve a verse, el encabezado
 * se agranda y el ciclo se repite (los botones nunca quedan quietos). Por la misma razón compacta
 * recién cuando el centinela de abajo sale de la vista y vuelve a la versión completa cuando el
 * de arriba entra: entre los dos hay un margen que no dispara nada.
 */
const MARGEN = 48;

export function EncabezadoFijo({ children }: { children: ReactNode }) {
  const arribaRef = useRef<HTMLDivElement>(null);
  const abajoRef = useRef<HTMLDivElement>(null);
  const encabezado = useRef<HTMLDivElement>(null);
  const altoCompleto = useRef(0);
  const altoCompacto = useRef(0);
  const [compacto, setCompacto] = useState(false);
  const [arriba, setArriba] = useState<number | null>(null);
  const [relleno, setRelleno] = useState(0);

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

  // El alto completo se toma mientras no está compacto; el relleno es lo que se achicó. Al
  // compactar, el relleno arranca con lo último que se midió (la primera vez, el alto completo:
  // sobra y nunca falta) y acá se ajusta al justo, así la página nunca queda más corta.
  useLayoutEffect(() => {
    const el = encabezado.current;
    if (!el) return;
    const alto = el.getBoundingClientRect().height;
    if (!compacto) {
      altoCompleto.current = alto;
    } else {
      altoCompacto.current = alto;
      setRelleno(Math.max(0, Math.round(altoCompleto.current - alto)));
    }
  }, [compacto]);

  useEffect(() => {
    const a = arribaRef.current;
    const b = abajoRef.current;
    if (!a || !b || arriba === null || typeof IntersectionObserver === "undefined") return;
    const compactar = (si: boolean) => {
      setCompacto(si);
      setRelleno(si ? Math.max(0, Math.round(altoCompleto.current - altoCompacto.current)) : 0);
    };
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (
            entry.target === b &&
            !entry.isIntersecting &&
            entry.boundingClientRect.top < arriba
          ) {
            compactar(true);
          } else if (entry.target === a && entry.isIntersecting) {
            compactar(false);
          }
        }
      },
      { rootMargin: `-${arriba}px 0px 0px 0px` },
    );
    obs.observe(a);
    obs.observe(b);
    return () => obs.disconnect();
  }, [arriba]);

  return (
    <>
      <div aria-hidden="true" className="relative h-px">
        <div ref={arribaRef} className="absolute inset-x-0 top-0 h-px" />
        <div ref={abajoRef} className="absolute inset-x-0 h-px" style={{ top: MARGEN }} />
      </div>
      <div
        ref={encabezado}
        data-testid="detalle-encabezado"
        data-compacto={compacto ? "true" : "false"}
        style={arriba === null ? undefined : { top: arriba }}
        className="group sticky top-0 z-10 -mx-4 border-b-2 border-line bg-surface px-4 py-3 sm:top-14 sm:mx-0 sm:rounded-card sm:border-2 sm:px-5"
      >
        {children}
      </div>
      {relleno > 0 ? <div aria-hidden="true" style={{ height: relleno }} /> : null}
    </>
  );
}
