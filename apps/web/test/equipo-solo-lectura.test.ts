import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `/equipo` es de solo lectura (R35-06). Acá, lo que se puede probar sin renderizar (este paquete de tests no
 * transforma JSX): (a) estático, el árbol de imports de la página no tiene formularios, botones, `action=`,
 * `formAction`, `"use server"` ni importa un archivo de acciones; (b) quién entra, sobre la función de acceso y
 * la lectura de datos; (c) los textos y los datos que llegan a la pantalla no traen `@`, `USD` ni `process.env`.
 * Lo que se renderiza de verdad (0 formularios y 0 botones, 404 para quien no es tester) lo cubre el e2e 477.
 */
const WEB = join(__dirname, "..");
const EQUIPO_DIR = join(WEB, "app", "(app)", "equipo");

const mocks = vi.hoisted(() => ({
  reviewer: true,
  throwInCheck: false,
  withUserCalls: 0,
}));

vi.mock("@/lib/academy-access", () => ({
  canReviewAcademy: async () => {
    if (mocks.throwInCheck) throw new Error("falló el chequeo");
    return mocks.reviewer;
  },
}));
vi.mock("../lib/academy-access", () => ({
  canReviewAcademy: async () => {
    if (mocks.throwInCheck) throw new Error("falló el chequeo");
    return mocks.reviewer;
  },
}));
vi.mock("../lib/db", () => ({
  withUser: async () => {
    mocks.withUserCalls += 1;
    return [];
  },
}));
vi.mock("../lib/careers-open", () => ({ getOpenCareers: async () => [] }));

beforeEach(() => {
  mocks.reviewer = true;
  mocks.throwInCheck = false;
  mocks.withUserCalls = 0;
});

/* ─────────── (a) estático ─────────── */

const IMPORT = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g;

function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = join(WEB, spec.slice(2));
  else if (spec.startsWith(".")) base = join(dirname(from), spec);
  else return null; // paquete de afuera
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function equipoFiles(): string[] {
  return readdirSync(EQUIPO_DIR, { recursive: true })
    .map(String)
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => join(EQUIPO_DIR, f));
}

/** Todos los archivos propios que alcanza el árbol de `/equipo` por sus imports. */
function tree(): string[] {
  const seen = new Set<string>();
  const queue = equipoFiles();
  while (queue.length) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const source = readFileSync(file, "utf8");
    for (const m of source.matchAll(IMPORT)) {
      const next = resolveImport(file, m[1]!);
      if (next) queue.push(next);
    }
  }
  return [...seen];
}

const rel = (f: string) => relative(WEB, f).replaceAll("\\", "/");

describe("(a) el árbol de /equipo es de solo lectura", () => {
  const files = tree();

  it("alcanza la página, el bloque del informe y los paneles que reutiliza", () => {
    const names = files.map(rel);
    expect(names).toContain("app/(app)/equipo/page.tsx");
    expect(names).toContain("app/(app)/equipo/informe-bloque.tsx");
    expect(names).toContain("app/(app)/admin/cobertura/cobertura-panel.tsx");
    expect(names).toContain("app/(app)/admin/metricas/usage-by-career-panel.tsx");
    expect(names).toContain("lib/equipo-data.ts");
  });

  it("ningún archivo del árbol tiene «use server» ni importa acciones", () => {
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source, `${rel(file)}: "use server"`).not.toMatch(/["']use server["']/);
      for (const m of source.matchAll(IMPORT)) {
        expect(m[1], `${rel(file)} importa ${m[1]}`).not.toMatch(/(^|[/-])actions?$/);
      }
    }
  });

  it("ninguna pantalla del árbol tiene <form, <button, action= ni formAction", () => {
    const ui = files.filter(
      (f) => f.endsWith(".tsx") && (rel(f).startsWith("app/") || rel(f).startsWith("components/")),
    );
    expect(ui.length).toBeGreaterThan(3);
    for (const file of ui) {
      const source = readFileSync(file, "utf8");
      expect(source, `${rel(file)}: <form`).not.toMatch(/<form[\s>]/);
      expect(source, `${rel(file)}: <button`).not.toMatch(/<button[\s>]/);
      expect(source, `${rel(file)}: <Button`).not.toMatch(/<(Submit)?Button[\s>]/);
      expect(source, `${rel(file)}: action=`).not.toMatch(/\baction\s*=/);
      expect(source, `${rel(file)}: formAction`).not.toMatch(/formAction/);
    }
  });

  it("la página comprueba el permiso y hace notFound antes de leer ningún dato", () => {
    const source = readFileSync(join(EQUIPO_DIR, "page.tsx"), "utf8");
    const check = source.indexOf("canViewRecorrido(userId)");
    const notFound = source.indexOf("if (!allowed) notFound()");
    const firstRead = Math.min(
      source.indexOf("getEquipoCobertura(userId)"),
      source.indexOf("getUsageByCareer(userId)"),
    );
    expect(check).toBeGreaterThan(-1);
    expect(notFound).toBeGreaterThan(check);
    expect(firstRead).toBeGreaterThan(notFound);
    // El chequeo que rompe cuenta como «no»
    expect(source).toMatch(/canViewRecorrido\(userId\)\.catch\(\(\) => false\)/);
  });

  it("el menú muestra «Equipo» solo a quien ve el recorrido, y la ruta es privada", () => {
    const nav = readFileSync(join(WEB, "app", "(app)", "more-nav.tsx"), "utf8");
    expect(nav).toMatch(
      /canViewRecorrido\(userId\)\)\s*\?\s*\[\.\.\.MORE, RECORRIDO_ITEM, EQUIPO_ITEM\]/,
    );
    const access = readFileSync(join(WEB, "lib", "route-access.ts"), "utf8");
    expect(access).toContain('"/equipo"');
  });
});

/* ─────────── (b) quién entra ─────────── */

// La importación dinámica de equipo-data arrastra adapters y pipeline: con la suite completa en paralelo pasa
// los 5 s por defecto (R35-08).
describe("(b) quién entra", { timeout: 30_000 }, () => {
  it("canViewRecorrido: una cuenta sin rol no entra, y si el chequeo rompe tampoco", async () => {
    const { canViewRecorrido } = await import("../lib/recorrido-access");
    mocks.reviewer = false;
    expect(await canViewRecorrido("u-sin-rol")).toBe(false);
    mocks.reviewer = true;
    expect(await canViewRecorrido("u-tester")).toBe(true);
  });

  it("getEquipoCobertura: sin permiso devuelve ok:false y no lee la base", async () => {
    const { getEquipoCobertura } = await import("../lib/equipo-data");
    mocks.reviewer = false;
    expect(await getEquipoCobertura("u-sin-rol")).toEqual({ ok: false });
    expect(mocks.withUserCalls).toBe(0);
  });

  it("getEquipoCobertura: si el chequeo rompe falla cerrado", async () => {
    const { getEquipoCobertura } = await import("../lib/equipo-data");
    mocks.throwInCheck = true;
    expect(await getEquipoCobertura("u-tester")).toEqual({ ok: false });
    expect(mocks.withUserCalls).toBe(0);
  });
});

/* ─────────── (c) lo que llega a la pantalla ─────────── */

describe("(c) textos y datos de /equipo", () => {
  it("no traen emails, montos en dólares ni variables", () => {
    for (const file of ["lib/textos-equipo.ts", "lib/informe-revision-datos.ts"]) {
      const source = readFileSync(join(WEB, file), "utf8");
      expect(source, `${file}: @`).not.toContain("@");
      expect(source, `${file}: USD`).not.toMatch(/USD/);
      expect(source, `${file}: process.env`).not.toContain("process.env");
    }
  });

  it("el árbol de /equipo no lee variables de entorno", () => {
    for (const file of tree().filter((f) => rel(f).startsWith("app/(app)/equipo/"))) {
      expect(readFileSync(file, "utf8"), rel(file)).not.toContain("process.env");
    }
  });
});

describe("el filtro del informe", () => {
  it("un estado conocido filtra y cualquier otra cosa cae en «todos»", async () => {
    const { parseEstadoFiltro, filtrarPuntos, contarPorEstado } =
      await import("../lib/equipo-informe");
    const { INFORME_REVISION_DATOS } = await import("../lib/informe-revision-datos");
    expect(parseEstadoFiltro("parcial")).toBe("parcial");
    expect(parseEstadoFiltro(["despues", "x"])).toBe("despues");
    expect(parseEstadoFiltro("<script>")).toBe("todos");
    expect(parseEstadoFiltro(undefined)).toBe("todos");
    const counts = contarPorEstado(INFORME_REVISION_DATOS);
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(159);
    expect(filtrarPuntos(INFORME_REVISION_DATOS, "parcial")).toHaveLength(counts.parcial);
    expect(filtrarPuntos(INFORME_REVISION_DATOS, "todos")).toHaveLength(159);
  });
});
