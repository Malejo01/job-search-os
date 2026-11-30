import type { Page } from "@playwright/test";

/** Un hallazgo de las auditorías de legibilidad (440, 486). */
export type Hallazgo = { codigo: string; elemento: string; detalle: string };

/**
 * Mide en la página lo que calcula el navegador y marca en rojo lo que no cumple (se evalúa dentro del
 * navegador): `tamano` (texto de menos de 12 px), `opacidad` (efectiva menor a 1), `color_transparente` (alfa
 * menor a 1) y `desborde_elemento` (lo que pasa el ancho de la ventana). Lo usan el 440 (R34-01) y el 486 (R35-08).
 */
export async function medirLegibilidad(page: Page): Promise<{
  hallazgos: Hallazgo[];
  chicos12a13: number;
  desborde: boolean;
}> {
  return page.evaluate(() => {
    const hallazgos: { codigo: string; elemento: string; detalle: string }[] = [];
    let chicos12a13 = 0;
    const describir = (el: Element) => {
      const clase = (el.getAttribute("class") ?? "").split(/\s+/).slice(0, 4).join(".");
      return `${el.tagName.toLowerCase()}${clase ? "." + clase : ""}`;
    };
    const opacidadEfectiva = (el: Element | null): number => {
      let o = 1;
      for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
      return o;
    };
    const ocultoParaTodos = (el: Element, css: CSSStyleDeclaration) => {
      if (css.display === "none" || css.visibility === "hidden") return true;
      const r = el.getBoundingClientRect();
      if (r.width <= 1 && r.height <= 1) return true; // sr-only
      return !!el.closest("nextjs-portal, script, style, noscript");
    };
    const marcar = (el: Element) => {
      (el as HTMLElement).style.outline = "2px solid #e11d48";
      (el as HTMLElement).style.outlineOffset = "1px";
    };
    const vistos = new Set<Element>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const texto = (node.textContent ?? "").trim();
      const el = node.parentElement;
      if (!texto || !el || vistos.has(el)) continue;
      vistos.add(el);
      const css = getComputedStyle(el);
      if (ocultoParaTodos(el, css)) continue;
      const px = parseFloat(css.fontSize);
      const op = opacidadEfectiva(el);
      const alfa = /rgba?\(([^)]+)\)/.exec(css.color)?.[1]?.split(/[\s,/]+/)[3];
      const snippet = texto.slice(0, 40);
      if (px < 12) {
        hallazgos.push({
          codigo: "tamano",
          elemento: describir(el),
          detalle: `${px} px · «${snippet}»`,
        });
        marcar(el);
      } else if (px < 14) {
        chicos12a13++;
      }
      if (op < 1 && op > 0) {
        hallazgos.push({
          codigo: "opacidad",
          elemento: describir(el),
          detalle: `opacidad ${op.toFixed(2)} · «${snippet}»`,
        });
        marcar(el);
      }
      if (alfa !== undefined && Number(alfa) < 1 && Number(alfa) > 0) {
        hallazgos.push({
          codigo: "color_transparente",
          elemento: describir(el),
          detalle: `alfa ${alfa} · «${snippet}»`,
        });
        marcar(el);
      }
    }
    const desborde =
      document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    if (desborde) {
      const ancho = document.documentElement.clientWidth;
      const pasados = Array.from(document.body.querySelectorAll("*"))
        .filter((el) => !el.closest("nextjs-portal"))
        .map((el) => ({ el, derecha: el.getBoundingClientRect().right }))
        .filter((x) => x.derecha > ancho + 1)
        .sort((a, b) => b.derecha - a.derecha)
        .slice(0, 5);
      for (const { el, derecha } of pasados) {
        hallazgos.push({
          codigo: "desborde_elemento",
          elemento: describir(el),
          detalle: `termina en ${Math.round(derecha)} px, la ventana mide ${ancho} px`,
        });
        marcar(el);
      }
    }
    return { hallazgos, chicos12a13, desborde };
  });
}
