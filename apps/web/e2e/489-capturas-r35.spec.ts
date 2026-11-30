import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { settleBrandMotion } from "./axe-helpers";
import {
  createEvaluation,
  createJob,
  deleteJob,
  ensureSecondUser,
  login,
  loginAsSecondUser,
} from "./helpers";

/**
 * Flujo 489 (R35-08): capturas de las pantallas de la tanda R35, antes y después, a 390 y 1280 px, en claro y
 * en oscuro. Solo con `CAPTURAS=1` o si existe `ops/capturas/r35/.generar`; sin esa señal se saltea (no afirma
 * nada de la pantalla: sirve igual sobre el árbol de antes y el de después). La etapa va en el nombre:
 * `ops/capturas/r35/.etapa` con el texto `antes` (o `CAPTURAS_ETAPA=antes`) = «antes»; si no, «despues».
 *
 * Datos ficticios: dos ofertas de «Empresa A» (evaluada y sin evaluar), que se borran al terminar. Las
 * pantallas nuevas (`/equipo`) solo existen en la etapa «despues»: si la ruta no responde, la captura queda
 * igual (muestra el 404). Las capturas van a `ops/capturas/r35/` (no se versiona).
 */
const OUT = join(__dirname, "..", "..", "..", "ops", "capturas", "r35");
const SHOTS = process.env.CAPTURAS === "1" || existsSync(join(OUT, ".generar"));
const ETAPA_FILE = join(OUT, ".etapa");
const ETAPA =
  process.env.CAPTURAS_ETAPA === "antes" ||
  (existsSync(ETAPA_FILE) && readFileSync(ETAPA_FILE, "utf8").trim() === "antes")
    ? "antes"
    : "despues";
const THEMES = ["claro", "oscuro"] as const;
const WIDTHS = [390, 1280] as const;

test.describe.configure({ mode: "serial" });
test.skip(!SHOTS, "sin CAPTURAS=1 ni ops/capturas/r35/.generar");
test.setTimeout(180_000);

const created: string[] = [];
let evaluada = "";
let sinEvaluar = "";

test.beforeAll(async () => {
  evaluada = await createJob({
    title: "Analista de datos (captura R35)",
    status: "evaluada",
    jdText: "Aviso ficticio.",
  });
  await createEvaluation(evaluada, { score: 7.4, accion: "aplicar" });
  sinEvaluar = await createJob({
    title: "Asistente administrativo (captura R35)",
    status: "pendiente_jd",
  });
  created.push(evaluada, sinEvaluar);
  await ensureSecondUser();
});

test.afterAll(async () => {
  for (const id of created) await deleteJob(id).catch(() => {});
});

async function shot(page: Page, name: string, width: number, theme: string): Promise<void> {
  await page.waitForLoadState("networkidle");
  await settleBrandMotion(page);
  // Las herramientas de desarrollo de Next no son parte de la app
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  mkdirSync(OUT, { recursive: true });
  await page.screenshot({
    path: join(OUT, `${name}-${width}-${theme}-${ETAPA}.png`),
    fullPage: true,
  });
}

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`pantallas de la persona A a ${width} px en ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.addInitScript((t) => localStorage.setItem("jso-tema", t), theme);
      await login(page);

      await page.goto(`/jobs/${evaluada}`);
      await shot(page, "01-detalle-evaluada", width, theme);
      if (ETAPA === "despues") {
        for (const tab of ["requisitos", "habilidades", "postularme"]) {
          await page.goto(`/jobs/${evaluada}?tab=${tab}`);
          await shot(page, `01-detalle-evaluada-${tab}`, width, theme);
        }
      }
      await page.goto(`/jobs/${sinEvaluar}`);
      await shot(page, "02-detalle-sin-evaluar", width, theme);
      await page.goto("/cv");
      await shot(page, "03-cv", width, theme);
      await page.goto("/market");
      await shot(page, "04-market", width, theme);
    });

    test(`pantallas de tester a ${width} px en ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.addInitScript((t) => localStorage.setItem("jso-tema", t), theme);
      await loginAsSecondUser(page);

      await page.goto("/recorrido");
      await shot(page, "05-recorrido", width, theme);
      if (ETAPA === "despues") {
        await page.goto("/equipo");
        await shot(page, "06-equipo", width, theme);
      }
    });
  }
}
