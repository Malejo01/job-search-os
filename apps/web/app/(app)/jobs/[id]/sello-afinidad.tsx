"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AFFINITY_PANEL_ID } from "@/components/affinity-seal-link";

/**
 * El sello del encabezado lleva al panel «Cómo calculamos la afinidad» (R17-03), que vive en el
 * Resumen. Es un link real: sin JavaScript (o desde otra pestaña) navega a `?…#composicion` y el
 * panel llega abierto (`DetallePestanas`). Con el panel ya en pantalla, lo abre, baja hasta él y le
 * da el foco, como antes.
 */
export function SelloAfinidad({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="inline-flex rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      onClick={(e) => {
        const panel = document.getElementById(AFFINITY_PANEL_ID);
        if (!(panel instanceof HTMLDetailsElement)) return;
        e.preventDefault();
        panel.open = true;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        panel.querySelector("summary")?.focus({ preventScroll: true });
      }}
    >
      {children}
    </Link>
  );
}
