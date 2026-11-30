#!/usr/bin/env node
/**
 * Genera `apps/web/lib/informe-revision-datos.ts` desde `docs/beta/verificacion-informe-ani.md` (R35-06 y R35-07).
 * Node puro, sin dependencias. Una fila por punto del informe de revisión: `{ id, linea, estado, ruta }`.
 *
 * - `linea`: la columna «De qué trata», tal cual.
 * - `estado`: normalizado a hecho | hecho_diferencia | parcial | pendiente | despues | decision.
 * - `ruta`: la primera ruta `/...` de «Cómo verlo», cortada en el primer `{`, `?` o `#`; sin ruta, `null`.
 *
 * Falla cerrado: una fila que no parsea (columnas de menos, estado desconocido, ID repetido o fuera de rango) corta
 * el script con el motivo y no escribe nada. Solo pasan al repo los IDs, la línea y el estado que ya están en el
 * documento. Uso: `node apps/web/scripts/gen-informe-revision-datos.mjs` (escribe) o con `--check` (no escribe y
 * devuelve 1 si el archivo generado quedó desfasado).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

export const ESTADOS = {
  hecho: "hecho",
  "hecho, con una diferencia": "hecho_diferencia",
  parcial: "parcial",
  pendiente: "pendiente",
  "después de abrir": "despues",
  "requiere decisión": "decision",
};

/** Cuántos puntos tiene cada parte del informe. */
export const ESPERADOS = { R: 38, S: 49, C: 72 };

const ROW = /^\|\s*([RSC])-(\d{2})\s*\|/;
const RUTA = /(?:^|[\s`(])(\/[a-z][a-z0-9-]*(?:\/(?:[a-z0-9-]+|\{[a-z]+\}))*)/;

/** La primera ruta de la celda «Cómo verlo», sin parámetros: «/jobs/{id}/postular» -> «/jobs». */
export function rutaDe(comoVerlo) {
  const m = RUTA.exec(comoVerlo);
  if (!m) return null;
  const ruta = m[1].split("{")[0].replace(/\/+$/, "");
  return ruta === "" ? null : ruta;
}

/** Las filas del documento. Lanza un `Error` con el motivo si algo no es como se espera. */
export function parseInformeRevision(markdown) {
  const rows = [];
  const seen = new Set();
  markdown.split(/\r?\n/).forEach((line, i) => {
    const head = ROW.exec(line);
    if (!head) return;
    const where = `línea ${i + 1} (${head[1]}-${head[2]})`;
    const cells = line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.trim());
    if (cells.length !== 5)
      throw new Error(`${where}: se esperaban 5 columnas y hay ${cells.length}`);
    const [id, linea, , estadoRaw, comoVerlo] = cells;
    const estado = ESTADOS[estadoRaw];
    if (!estado) throw new Error(`${where}: estado desconocido «${estadoRaw}»`);
    if (!linea) throw new Error(`${where}: falta «De qué trata»`);
    const n = Number(head[2]);
    if (n < 1 || n > ESPERADOS[head[1]]) throw new Error(`${where}: ID fuera de rango`);
    if (seen.has(id)) throw new Error(`${where}: ID repetido`);
    seen.add(id);
    rows.push({ id, linea, estado, ruta: rutaDe(comoVerlo) });
  });
  const total = ESPERADOS.R + ESPERADOS.S + ESPERADOS.C;
  if (rows.length !== total) throw new Error(`se esperaban ${total} puntos y hay ${rows.length}`);
  return rows;
}

/** El contenido del archivo `.ts` generado. */
export function renderInformeRevisionTs(rows) {
  const body = rows
    .map((r) =>
      // Una propiedad por línea; el archivo lleva `prettier-ignore`, así pasa `prettier --check` tal cual
      [
        "  {",
        `    id: ${JSON.stringify(r.id)},`,
        `    linea: ${JSON.stringify(r.linea)},`,
        `    estado: ${JSON.stringify(r.estado)},`,
        `    ruta: ${JSON.stringify(r.ruta)},`,
        "  },",
      ].join("\n"),
    )
    .join("\n");
  return `// GENERADO por apps/web/scripts/gen-informe-revision-datos.mjs desde docs/beta/verificacion-informe-ani.md.
// No se edita a mano: un test falla si queda desfasado del documento.
// prettier-ignore
export type InformeEstado =
  | "hecho"
  | "hecho_diferencia"
  | "parcial"
  | "pendiente"
  | "despues"
  | "decision";

export type InformePunto = {
  id: string;
  linea: string;
  estado: InformeEstado;
  /** Primera ruta de «Cómo verlo» (sin parámetros), o null si el punto no tiene pantalla. */
  ruta: string | null;
};

// prettier-ignore
export const INFORME_REVISION_DATOS: readonly InformePunto[] = [
${body}
];
`;
}

const here = dirname(fileURLToPath(import.meta.url));
export const DOC_PATH = resolve(here, "../../../docs/beta/verificacion-informe-ani.md");
export const OUT_PATH = join(here, "../lib/informe-revision-datos.ts");

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const next = renderInformeRevisionTs(parseInformeRevision(readFileSync(DOC_PATH, "utf8")));
    if (process.argv.includes("--check")) {
      let current = "";
      try {
        current = readFileSync(OUT_PATH, "utf8");
      } catch {
        // sin archivo: desfasado
      }
      if (current !== next) {
        process.stderr.write(
          "informe-revision-datos.ts está desfasado: corré el script sin --check.\n",
        );
        process.exit(1);
      }
    } else {
      writeFileSync(OUT_PATH, next);
      process.stdout.write("informe-revision-datos.ts escrito (159 puntos).\n");
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    process.stderr.write(`gen-informe-revision-datos: ${reason}\n`);
    process.exit(1);
  }
}
