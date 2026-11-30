"use client";

import { animate } from "framer-motion/dom";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Entrada de los gráficos de `/market` (R35-04). Cliente mínimo: una sola vez al montar, un fundido corto con un
 * leve subir. Con `prefers-reduced-motion` no hace nada. El HTML del servidor ya trae los gráficos completos y
 * visibles: sin JavaScript (o antes de hidratar) se ven igual, solo que sin la entrada.
 */
export function ChartReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controls = animate(
      el,
      { opacity: [0, 1], transform: ["translateY(8px)", "translateY(0px)"] },
      { duration: 0.45, ease: "easeOut" },
    );
    return () => controls.stop();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
