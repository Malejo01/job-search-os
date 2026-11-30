import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { axeSummary, settleBrandMotion } from "./axe-helpers";
import {
  createEvaluation,
  createJob,
  deleteJob,
  ensureSecondUser,
  login,
  loginAsSecondUser,
} from "./helpers";
import { medirLegibilidad, type Hallazgo } from "./legibilidad-medir";

/**
 * Flujo 486 (R35-08): auditoría de legibilidad y axe de las pantallas que tocó la tanda R35, con el método del
 * 440 (R34-01): el detalle de una oferta en sus cuatro pestañas (evaluada y sin evaluar), «Tu CV» en sus tres
 * vistas, `/market`, `/recorrido` (con y sin filtro del informe) y `/equipo`. En claro y oscuro, a 390 y a
 * 1280 px y con el zoom al 200 % (mitad del ancho de ventana). Cuenta texto de menos de 12 px, opacidad o alfa
 * menor a 1 en un texto, desborde horizontal y **todas** las violaciones de axe (WCAG 2.1 A y AA).
 *
 * Solo corre con `AUDITORIA=1` o si existe `ops/capturas/r35/legibilidad/.generar`. De cada pantalla con
 * hallazgos deja una captura marcada y `resumen-*.md` (no se versiona). Datos ficticios: dos ofertas de la
 * persona A que se borran al terminar.
 */
const OUT = join(__dirname, "..", "..", "..", "ops", "capturas", "r35", "legibilidad");
const RUN = process.env.AUDITORIA === "1" || existsSync(join(OUT, ".generar"));
const THEMES = ["claro", "oscuro"] as const;
const WIDTHS = [390, 1280] as const;
const ZOOMS = [100, 200] as const;

test.describe.configure({ mode: "serial" });
test.skip(!RUN, "sin AUDITORIA=1 ni ops/capturas/r35/legibilidad/.generar");
test.setTimeout(600_000);

type Fila = {
  pantalla: string;
  ancho: number;
  tema: string;
  zoom: number;
  porCodigo: Record<string, number>;
  ejemplos: Hallazgo[];
  captura: string | null;
};
const filas: Fila[] = [];
const created: string[] = [];
let evaluada = "";
let sinEvaluar = "";

test.beforeAll(async () => {
  evaluada = await createJob({
    title: "Analista de datos (auditoría R35)",
    status: "evaluada",
    jdText: "Aviso ficticio.",
  });
  await createEvaluation(evaluada, { score: 7.4, accion: "aplicar" });
  sinEvaluar = await createJob({
    title: "Asistente administrativo (auditoría R35)",
    status: "pendiente_jd",
  });
  created.push(evaluada, sinEvaluar);
  await ensureSecondUser();
});

test.afterAll(async () => {
  for (const id of created) await deleteJob(id).catch(() => {});
  mkdirSync(OUT, { recursive: true });
  const total = filas.reduce(
    (n, f) => n + Object.values(f.porCodigo).reduce((a, b) => a + b, 0),
    0,
  );
  const lineas = [
    "# Auditoría de legibilidad y axe · pantallas de la tanda R35 (R35-08)",
    "",
    `Generada el ${new Date().toISOString().slice(0, 10)}. Hallazgos en total: ${total}.`,
    "",
    "| Pantalla | Ancho | Tema | Zoom | Tamaño < 12 px | Opacidad | Color transparente | axe | Desborde | Captura |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...filas.map(
      (f) =>
        `| ${f.pantalla} | ${f.ancho} | ${f.tema} | ${f.zoom} % | ${f.porCodigo.tamano ?? 0} | ${f.porCodigo.opacidad ?? 0} | ${f.porCodigo.color_transparente ?? 0} | ${f.porCodigo.axe ?? 0} | ${f.porCodigo.desborde ?? 0} | ${f.captura ?? "—"} |`,
    ),
    "",
    "## Ejemplos por pantalla (hasta 12 por fila)",
    "",
    ...filas
      .filter((f) => f.ejemplos.length)
      .flatMap((f) => [
        `### ${f.pantalla} · ${f.ancho} px · ${f.tema} · ${f.zoom} %`,
        ...f.ejemplos.slice(0, 12).map((e) => `- \`${e.codigo}\` ${e.elemento}: ${e.detalle}`),
        "",
      ]),
  ];
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  writeFileSync(join(OUT, `resumen-${stamp}.md`), lineas.join("\n"));
});

async function auditar(
  page: Page,
  pantalla: string,
  ruta: string,
  ancho: number,
  tema: string,
  zoom: number,
): Promise<void> {
  const r = await page.goto(ruta);
  if (!r || r.status() >= 400) {
    filas.push({
      pantalla: `${pantalla} (HTTP ${r?.status() ?? "?"})`,
      ancho,
      tema,
      zoom,
      porCodigo: { http: 1 },
      ejemplos: [],
      captura: null,
    });
    return;
  }
  await page.waitForLoadState("networkidle");
  await settleBrandMotion(page);
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  const axe = await axeSummary(page);
  const { hallazgos, desborde } = await medirLegibilidad(page);
  for (const v of axe.violations)
    hallazgos.push({ codigo: "axe", elemento: "axe", detalle: v.slice(0, 200) });
  if (desborde)
    hallazgos.push({ codigo: "desborde", elemento: "html", detalle: "se desplaza en horizontal" });
  const porCodigo: Record<string, number> = {};
  for (const h of hallazgos) porCodigo[h.codigo] = (porCodigo[h.codigo] ?? 0) + 1;
  let captura: string | null = null;
  if (hallazgos.length) {
    mkdirSync(OUT, { recursive: true });
    captura = `${pantalla}-${ancho}-${tema}-z${zoom}.png`;
    await page.screenshot({ path: join(OUT, captura), fullPage: true });
  }
  filas.push({ pantalla, ancho, tema, zoom, porCodigo, ejemplos: hallazgos, captura });
}

for (const tema of THEMES) {
  for (const ancho of WIDTHS) {
    for (const zoom of ZOOMS) {
      test(`persona A a ${ancho} px, zoom ${zoom} %, en ${tema}`, async ({ page }) => {
        await page.setViewportSize({ width: Math.round((ancho * 100) / zoom), height: 844 });
        await page.addInitScript((t) => localStorage.setItem("jso-tema", t), tema);
        await login(page);
        const pantallas: [string, string][] = [
          ["detalle-resumen", `/jobs/${evaluada}`],
          ["detalle-requisitos", `/jobs/${evaluada}?tab=requisitos`],
          ["detalle-habilidades", `/jobs/${evaluada}?tab=habilidades`],
          ["detalle-postularme", `/jobs/${evaluada}?tab=postularme`],
          ["detalle-sin-evaluar", `/jobs/${sinEvaluar}?tab=requisitos`],
          ["cv-editar", "/cv?vista=editar"],
          ["cv-ver", "/cv?vista=ver&plantilla=moderna"],
          ["cv-descargar", "/cv?vista=descargar"],
          ["mercado", "/market"],
        ];
        for (const [nombre, ruta] of pantallas)
          await auditar(page, nombre, ruta, ancho, tema, zoom);
      });

      test(`tester a ${ancho} px, zoom ${zoom} %, en ${tema}`, async ({ page }) => {
        await page.setViewportSize({ width: Math.round((ancho * 100) / zoom), height: 844 });
        await page.addInitScript((t) => localStorage.setItem("jso-tema", t), tema);
        await loginAsSecondUser(page);
        const pantallas: [string, string][] = [
          ["recorrido", "/recorrido"],
          ["recorrido-informe-parcial", "/recorrido?estado=parcial"],
          ["equipo", "/equipo"],
          ["equipo-informe-hecho", "/equipo?estado=hecho"],
        ];
        for (const [nombre, ruta] of pantallas)
          await auditar(page, nombre, ruta, ancho, tema, zoom);
      });
    }
  }
}
