import { expect, test } from "@playwright/test";
import { eq } from "drizzle-orm";
import * as s from "@job-search-os/db/schema";
import { E2E_B_USER_ID, ensureSecondUser, loginAsSecondUser, ownerDb } from "./helpers";

/**
 * Flujo 469 (R35-03): «Tu CV» como editor con vista previa. Persona B (tester, con la puerta de dos caminos).
 * - La puerta: una cuenta que solo hizo el alta (solo el inglés) la ve; con otra sección cargada, no.
 * - Con datos: la franja del diagnóstico, las ocho secciones con su estado y una sola abierta por vez.
 * - Editar los links (sección «Links») cambia la vista previa; la plantilla viaja en la URL y cambia la
 *   vista previa y las descargas (PDF con Times o Helvetica, DOCX con su fuente).
 * - Celular (390 px): pestañas Editar · Ver · Descargar en la URL, con las flechas del teclado.
 * El estado «completo» no se arma por la base (el resumen solo se confirma en el asistente): lo cubre
 * `cv-screen.test.ts`. Datos inventados; todo lo que toca B se restaura al terminar.
 */
test.describe.configure({ mode: "serial" });

const EMPRESA = `Empresa Ficticia Editor ${Date.now()}`;
const LINKEDIN = "https://linkedin.example.com/in/persona-ficticia-editor";

let englishBefore: string | null = null;
let linksBefore: Record<string, string> | null = null;

async function setEnglish(value: string | null) {
  const { db, close } = ownerDb();
  try {
    await db
      .update(s.profiles)
      .set({ englishCefr: value })
      .where(eq(s.profiles.userId, E2E_B_USER_ID));
  } finally {
    await close();
  }
}

async function cleanHistory() {
  const { db, close } = ownerDb();
  try {
    await db.delete(s.careerHistory).where(eq(s.careerHistory.userId, E2E_B_USER_ID));
  } finally {
    await close();
  }
}

async function addJob() {
  const { db, close } = ownerDb();
  try {
    await db.insert(s.careerHistory).values({
      userId: E2E_B_USER_ID,
      kind: "trabajo",
      organization: EMPRESA,
      title: "Analista de Pruebas",
      startMonth: "2022-03",
      bullets: ["Armé reportes semanales para el equipo"],
      sort: 0,
    });
  } finally {
    await close();
  }
}

test.beforeAll(async () => {
  await ensureSecondUser();
  const { db, close } = ownerDb();
  try {
    const [p] = await db
      .select({ english: s.profiles.englishCefr })
      .from(s.profiles)
      .where(eq(s.profiles.userId, E2E_B_USER_ID));
    englishBefore = p?.english ?? null;
    const [row] = await db
      .select({ links: s.applicationSettings.links })
      .from(s.applicationSettings)
      .where(eq(s.applicationSettings.userId, E2E_B_USER_ID));
    linksBefore = (row?.links as Record<string, string> | undefined) ?? null;
  } finally {
    await close();
  }
  await cleanHistory();
});

test.afterAll(async () => {
  await cleanHistory();
  await setEnglish(englishBefore);
  const { db, close } = ownerDb();
  try {
    if (linksBefore) {
      await db
        .update(s.applicationSettings)
        .set({ links: linksBefore })
        .where(eq(s.applicationSettings.userId, E2E_B_USER_ID));
    } else {
      await db.delete(s.applicationSettings).where(eq(s.applicationSettings.userId, E2E_B_USER_ID));
    }
  } finally {
    await close();
  }
});

test.describe("Flujo 469: Tu CV como editor", () => {
  // El proyecto de Playwright corre a 390 px; salvo el test del celular, la pantalla se prueba en dos columnas
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("la puerta: sin nada y con solo el inglés del alta se ve; el editor no", async ({
    page,
  }) => {
    await setEnglish(null);
    await loginAsSecondUser(page);
    await page.goto("/cv");
    await expect(page.getByTestId("cv-door")).toBeVisible();
    await expect(page.getByTestId("cv-secciones")).toHaveCount(0);

    // La cuenta que solo hizo el alta: el inglés (obligatorio) no cuenta como «algo cargado»
    await setEnglish("B2");
    await page.goto("/cv");
    const door = page.getByTestId("cv-door");
    await expect(door.getByRole("link", { name: "Tengo CV", exact: true })).toBeVisible();
    await expect(door.getByRole("link", { name: "No tengo CV", exact: true })).toBeVisible();
    await expect(page.getByTestId("cv-secciones")).toHaveCount(0);
    await expect(page.getByTestId("cv-seguir")).toHaveCount(0);
  });

  test("con una sección cargada: sin puerta, franja, estados y una sola sección abierta", async ({
    page,
  }) => {
    await setEnglish("B2");
    await addJob();
    await loginAsSecondUser(page);
    await page.goto("/cv");
    await expect(page.getByTestId("cv-door")).toHaveCount(0);

    // Franja: palabra del nivel y número, y el detalle se abre con «Ver qué falta»
    const franja = page.getByTestId("cv-franja");
    await expect(franja).toBeVisible();
    await expect(page.getByTestId("cv-franja-nota")).toHaveText(
      /^(Sólido|En camino|Para reforzar|Sin empezar) · \d{1,2}\/10$|^Todavía no hay datos para medirlo$/,
    );
    const detalle = page.getByTestId("cv-franja-detalle");
    await expect(detalle).not.toHaveAttribute("open", "");
    await detalle.getByText("Ver qué falta").click();
    await expect(detalle).toHaveAttribute("open", "");

    // Ocho secciones, cada una con su estado en palabras
    await expect(page.getByTestId("cv-secciones").locator("details")).toHaveCount(8);
    await expect(page.getByTestId("cv-sec-experience-estado")).toHaveText("Completa");
    await expect(page.getByTestId("cv-sec-languages-estado")).toHaveText("Completa");
    await expect(page.getByTestId("cv-sec-summary-estado")).toHaveText("Vacía");
    await expect(page.getByTestId("cv-sec-education-estado")).toHaveText("Vacía");
    await expect(page.getByTestId("cv-sec-experience")).toContainText(EMPRESA.slice(0, 5));

    // Una sola abierta por vez
    await page.goto("/cv?seccion=education");
    await expect(page.getByTestId("cv-sec-education")).toHaveAttribute("open", "");
    await expect(page.getByTestId("cv-sec-summary")).not.toHaveAttribute("open", "");
    await page.getByTestId("cv-sec-experience").locator("summary").click();
    await expect(page.getByTestId("cv-sec-experience")).toHaveAttribute("open", "");
    await expect(page.getByTestId("cv-sec-education")).not.toHaveAttribute("open", "");

    // Un valor desconocido de `seccion` no rompe nada
    const res = await page.goto("/cv?seccion=otra-cosa&vista=nada&plantilla=nada");
    expect(res?.status()).toBe(200);
    await expect(page.getByTestId("cv-preview")).toHaveAttribute("data-plantilla", "clasica");
  });

  test("editar los links cambia la vista previa", async ({ page }) => {
    await loginAsSecondUser(page);
    await page.goto("/cv?seccion=links");
    const form = page.getByTestId("cv-links");
    await expect(form).toBeVisible();
    await form.getByLabel("LinkedIn").fill(LINKEDIN);
    await form.getByRole("button", { name: "Guardar links" }).click();
    await expect(form.getByText("Guardado.")).toBeVisible();
    await expect(page.getByTestId("cv-preview")).toContainText(`LinkedIn: ${LINKEDIN}`);
    // La sección abierta y la plantilla se conservan al actualizar la vista previa
    await page.getByTestId("cv-opciones").getByLabel("Incluir mi LinkedIn").uncheck();
    await expect(page.getByTestId("cv-preview")).not.toContainText(LINKEDIN);
    expect(page.url()).toContain("seccion=links");
  });

  test("la plantilla va en la URL y cambia la vista previa", async ({ page }) => {
    await loginAsSecondUser(page);
    await page.goto("/cv");
    const preview = page.getByTestId("cv-preview");
    await expect(preview).toHaveAttribute("data-plantilla", "clasica");
    await expect(page.getByTestId("cv-plantilla-clasica")).toHaveAttribute("aria-current", "true");
    const fuente = () => preview.evaluate((el) => getComputedStyle(el).fontFamily);
    expect(await fuente()).toMatch(/Times|serif/i);

    await page.getByTestId("cv-plantilla-moderna").click();
    await page.waitForURL(/plantilla=moderna/);
    await expect(preview).toHaveAttribute("data-plantilla", "moderna");
    await expect(page.getByTestId("cv-plantilla-moderna")).toHaveAttribute("aria-current", "true");
    expect(await fuente()).toMatch(/Helvetica|Arial|sans/i);
    // Moderna: el nombre lleva el color de acento (no es negro)
    const color = await preview
      .getByRole("heading", { level: 1 })
      .evaluate((el) => getComputedStyle(el).color);
    expect(color).not.toBe("rgb(24, 24, 27)");

    await page.getByTestId("cv-plantilla-compacta").click();
    await page.waitForURL(/plantilla=compacta/);
    await expect(preview).toHaveAttribute("data-plantilla", "compacta");
    // Compacta: nombre y puesto o contacto en la misma línea del título; sigue habiendo un h1 y títulos
    await expect(preview.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(preview.getByRole("heading", { name: "Experiencia", level: 2 })).toBeVisible();
  });

  test("las descargas usan la plantilla elegida (PDF y DOCX)", async ({ page }) => {
    test.setTimeout(150_000);
    await loginAsSecondUser(page);
    await page.goto("/cv?plantilla=moderna");

    // El botón pide el PDF con la plantilla de la URL
    const pedido = page.waitForRequest(/\/api\/cv\/pdf\?.*plantilla=moderna/);
    const descarga = page.waitForEvent("download");
    await page.getByTestId("cv-descargar-pdf").click();
    const igual = page.getByTestId("cv-descargar-igual");
    await igual
      .waitFor({ state: "visible", timeout: 2000 })
      .then(() => igual.click())
      .catch(() => undefined);
    await pedido;
    expect((await descarga).suggestedFilename()).toMatch(/\.pdf$/);
    // y el link del DOCX lleva la misma plantilla
    await expect(page.getByTestId("cv-descargar-docx")).toHaveAttribute(
      "href",
      /\/api\/cv\/docx\?.*plantilla=moderna/,
    );

    // Los archivos son distintos por plantilla: Times en la Clásica, Helvetica en la Moderna
    const clasica = await page.request.get("/api/cv/pdf?lang=es&plantilla=clasica");
    expect(clasica.status()).toBe(200);
    const moderna = await page.request.get("/api/cv/pdf?lang=es&plantilla=moderna");
    expect(moderna.status()).toBe(200);
    const a = (await clasica.body()).toString("latin1");
    const b = (await moderna.body()).toString("latin1");
    expect(a.startsWith("%PDF-1.4")).toBe(true);
    expect(a).toMatch(/\/F3 [\d.]+ Tf/);
    expect(b).not.toMatch(/\/F3 [\d.]+ Tf/);
    expect(a).not.toBe(b);

    const docx = await page.request.get("/api/cv/docx?lang=es&plantilla=compacta");
    expect(docx.status()).toBe(200);
    const bytes = await docx.body();
    expect(bytes.subarray(0, 2).toString("latin1")).toBe("PK");
    expect(bytes.toString("utf8")).toContain("Calibri");
  });

  test("celular: pestañas Editar · Ver · Descargar en la URL y con flechas", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginAsSecondUser(page);
    await page.goto("/cv");
    const tabs = page.getByTestId("cv-vista-tabs");
    await expect(tabs).toBeVisible();
    await expect(tabs.getByRole("tab")).toHaveCount(3);
    // Editar por defecto: las secciones se ven y la vista previa no
    await expect(page.getByTestId("cv-tab-editar")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("cv-secciones")).toBeVisible();
    await expect(page.getByTestId("cv-preview")).toBeHidden();
    await expect(page.getByTestId("cv-franja")).toBeVisible();

    await page.getByTestId("cv-tab-ver").click();
    await page.waitForURL(/vista=ver/);
    await expect(page.getByTestId("cv-preview")).toBeVisible();
    await expect(page.getByTestId("cv-secciones")).toBeHidden();
    await expect(page.getByTestId("cv-plantilla-compacta")).toBeVisible();

    // Flechas del teclado: de «Ver» a «Descargar»
    await page.getByTestId("cv-tab-ver").focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForURL(/vista=descargar/);
    await expect(page.getByTestId("cv-tab-descargar")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("cv-descargar-pdf")).toBeVisible();
    await expect(page.getByTestId("cv-preview")).toBeHidden();

    // Sin desborde horizontal en ninguna de las tres vistas
    for (const vista of ["editar", "ver", "descargar"]) {
      await page.goto(`/cv?vista=${vista}`);
      const { scrollWidth, ancho } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        ancho: window.innerWidth,
      }));
      expect(scrollWidth, vista).toBeLessThanOrEqual(ancho);
    }
  });

  test("computadora: dos columnas con la vista previa fija al lado de las secciones", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAsSecondUser(page);
    await page.goto("/cv");
    await expect(page.getByTestId("cv-vista-tabs")).toBeHidden();
    const secciones = await page.getByTestId("cv-secciones").boundingBox();
    const preview = await page.getByTestId("cv-preview").boundingBox();
    expect(secciones && preview).toBeTruthy();
    // Una al lado de la otra: la vista previa empieza a la derecha de las secciones
    expect(preview!.x).toBeGreaterThan(secciones!.x + secciones!.width - 1);
    await expect(page.getByTestId("cv-descargar-pdf")).toBeVisible();
  });
});
