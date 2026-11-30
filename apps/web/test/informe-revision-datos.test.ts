import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Datos del informe de revisión (R35-06/07): `lib/informe-revision-datos.ts` se genera desde
 * `docs/beta/verificacion-informe-ani.md` con `scripts/gen-informe-revision-datos.mjs`. Este test falla si el
 * archivo generado quedó desfasado del documento, si no son los 159 puntos o si el parseo no falla cerrado.
 * Para regenerar sin correr el script a mano: poné `REGENERAR = true`, corré este archivo y volvé a `false`.
 */
const REGENERAR = false;

type Punto = { id: string; linea: string; estado: string; ruta: string | null };
type Gen = {
  parseInformeRevision: (md: string) => Punto[];
  renderInformeRevisionTs: (rows: Punto[]) => string;
  rutaDe: (s: string) => string | null;
  DOC_PATH: string;
  OUT_PATH: string;
};

// Ruta en una variable: el `.mjs` no tiene tipos y así TypeScript no lo resuelve
const SCRIPT = "../scripts/gen-informe-revision-datos.mjs";
const load = async () => (await import(/* @vite-ignore */ SCRIPT)) as Gen;

describe("informe-revision-datos", () => {
  it("el archivo generado coincide con el documento", async () => {
    const gen = await load();
    const next = gen.renderInformeRevisionTs(
      gen.parseInformeRevision(readFileSync(gen.DOC_PATH, "utf8")),
    );
    if (REGENERAR) writeFileSync(gen.OUT_PATH, next);
    expect(readFileSync(gen.OUT_PATH, "utf8")).toBe(next);
  });

  it("son 159 puntos únicos: R-01…R-38, S-01…S-49 y C-01…C-72", async () => {
    const { INFORME_REVISION_DATOS: rows } = await import("../lib/informe-revision-datos");
    expect(rows).toHaveLength(159);
    const expected = [
      ...Array.from({ length: 38 }, (_, i) => `R-${String(i + 1).padStart(2, "0")}`),
      ...Array.from({ length: 49 }, (_, i) => `S-${String(i + 1).padStart(2, "0")}`),
      ...Array.from({ length: 72 }, (_, i) => `C-${String(i + 1).padStart(2, "0")}`),
    ];
    expect(rows.map((r) => r.id)).toEqual(expected);
    expect(new Set(rows.map((r) => r.id)).size).toBe(159);
    for (const r of rows) {
      expect(r.linea.length).toBeGreaterThan(0);
      expect(r.ruta === null || r.ruta.startsWith("/")).toBe(true);
    }
  });

  it("falla cerrado: una fila que no parsea corta, no se saltea", async () => {
    const gen = await load();
    const md = readFileSync(gen.DOC_PATH, "utf8");
    // Estado desconocido
    expect(() => gen.parseInformeRevision(md.replace("| R-03 | ", "| R-03 | x |"))).toThrow();
    // Un punto menos
    expect(() => gen.parseInformeRevision(md.replace(/^\| C-72 \|.*$/m, ""))).toThrow(/159/);
    // ID repetido
    expect(() =>
      gen.parseInformeRevision(`${md}\n| R-01 | otra | R30 | hecho | \`/jobs\` |\n`),
    ).toThrow(/repetido/);
  });

  it("la ruta es la primera de «Cómo verlo», sin parámetros", async () => {
    const { rutaDe } = await load();
    expect(rutaDe("`/jobs/{id}`, «Requisitos»")).toBe("/jobs");
    expect(rutaDe("`/jobs/{id}/postular`, «Revisar»")).toBe("/jobs");
    expect(rutaDe("`/market`: cada bloque")).toBe("/market");
    expect(rutaDe("`/jobs?estado=descartada`")).toBe("/jobs");
    expect(rutaDe("Test del glosario sobre los textos")).toBeNull();
    expect(rutaDe("y/o más")).toBeNull();
  });
});
