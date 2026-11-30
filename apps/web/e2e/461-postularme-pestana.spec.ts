import * as s from "@job-search-os/db/schema";
import { expect, test } from "@playwright/test";
import { eq } from "drizzle-orm";
import { axeSummary } from "./axe-helpers";
import {
  E2E_B_USER_ID,
  ensureSecondUser,
  loginAsSecondUser,
  ownerDb,
  removeSecondUser,
} from "./helpers";

/**
 * Flujo 461 (R35-05): «Preparar mi postulación» dentro de la pestaña Postularme. Muestra revisar, adaptar,
 * versiones y descarga; la descarga con `plantilla=moderna` responde un PDF; la ruta vieja redirige; y a 390 px el
 * botón fijo de salida no pisa ni tapa lo último del panel. Persona B, datos inventados.
 */
const AVISO = "https://www.empleos-empresa-a.example/ofertas/461";
let jobId = "";

test.describe("Flujo 461: Postularme integra «Preparar mi postulación»", () => {
  test.beforeAll(async () => {
    await ensureSecondUser();
    const { db, close } = ownerDb();
    try {
      const [j] = await db
        .insert(s.jobs)
        .values({
          userId: E2E_B_USER_ID,
          companyRaw: "Empresa Ñandú B",
          title: "Analista de Datos (Remoto)",
          titleNormalized: "analista de datos",
          canonicalUrl: AVISO,
          status: "evaluada",
          jdText: "JD ficticia para la pestaña Postularme.",
          flags: [],
          firstSeenAt: new Date(),
        })
        .returning({ id: s.jobs.id });
      jobId = j!.id;
      await db.insert(s.careerHistory).values({
        userId: E2E_B_USER_ID,
        kind: "trabajo",
        organization: "Empresa A",
        title: "Analista",
        startMonth: "2022-01",
        bullets: ["Armé reportes mensuales", "Coordiné al equipo"],
      });
    } finally {
      await close();
    }
  });

  test.afterAll(async () => {
    const { db, close } = ownerDb();
    try {
      await db.delete(s.jobs).where(eq(s.jobs.id, jobId));
      await db.delete(s.careerHistory).where(eq(s.careerHistory.userId, E2E_B_USER_ID));
    } finally {
      await close();
    }
    await removeSecondUser();
  });

  test("la pestaña junta revisar, versiones, descarga, formulario y pasos finales", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAsSecondUser(page);
    await page.goto(`/jobs/${jobId}?tab=postularme`);
    await expect(page.getByRole("tab", { name: /Postularme/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      page.getByRole("heading", { level: 2, name: "Preparar mi postulación" }),
    ).toBeVisible();
    await expect(page.getByTestId("postular-respuestas")).toBeVisible();
    await expect(page.getByTestId("postular-cv-oferta")).toBeVisible();
    await expect(page.getByTestId("postular-descargar")).toBeVisible();
    await expect(page.getByTestId("descargar-base")).toBeVisible();
    await expect(page.getByTestId("postular-formulario")).toBeVisible();
    await expect(page.getByTestId("postular-checklist").getByRole("listitem")).toHaveCount(5);
    // Adaptar y versiones van juntas: o están las dos (adaptación encendida) o ninguna. Las versiones salen del
    // servidor; «Adaptar» es un chunk que se carga después (lazy): se espera a que aparezca, no se cuenta al vuelo
    const versiones =
      (await page.getByTestId("descargar-adaptada").count()) +
      (await page.getByTestId("descargar-adaptada-vacia").count());
    if (versiones > 0) await expect(page.getByTestId("postular-tailor")).toBeVisible();
    else await expect(page.getByTestId("postular-tailor")).toHaveCount(0);
    // Un solo botón de salida a la vista, el del encabezado
    const salida = page.getByRole("link", { name: /Ir a postularme/ }).filter({ visible: true });
    await expect(salida).toHaveCount(1);
    await expect(salida).toHaveAttribute("href", AVISO);
    await expect(page.getByTestId("salida-indicacion")).toBeVisible();
  });

  test("la plantilla se elige con links y la descarga lleva plantilla=moderna y responde un PDF", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAsSecondUser(page);
    await page.goto(`/jobs/${jobId}?tab=postularme`);
    const selector = page.getByTestId("plantilla-selector");
    await expect(selector.getByRole("link")).toHaveCount(3);
    // Por defecto, Clásica y la descarga sin parámetro (la dirección de siempre)
    await expect(page.getByTestId("plantilla-clasica")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("descargar-cv-oferta")).toHaveAttribute(
      "href",
      `/jobs/${jobId}/postular/descargar`,
    );

    await page.getByTestId("plantilla-moderna").click();
    await expect(page).toHaveURL(/[?&]plantilla=moderna/);
    await expect(page).toHaveURL(/[?&]tab=postularme/);
    await expect(page.getByTestId("plantilla-moderna")).toHaveAttribute("aria-current", "true");
    const pdf = page.getByTestId("descargar-base-pdf");
    await expect(pdf).toHaveAttribute("href", /plantilla=moderna/);
    await expect(pdf).toHaveAttribute("href", /formato=pdf/);
    await expect(page.getByTestId("descargar-cv-oferta")).toHaveAttribute(
      "href",
      `/jobs/${jobId}/postular/descargar?plantilla=moderna`,
    );

    const href = (await pdf.getAttribute("href"))!;
    const res = await page.request.get(href);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("application/pdf");
    expect((await res.body()).subarray(0, 5).toString("latin1")).toBe("%PDF-");

    // Una plantilla que no existe cae en Clásica
    await page.goto(`/jobs/${jobId}?tab=postularme&plantilla=no-existe`);
    await expect(page.getByTestId("plantilla-clasica")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("descargar-base-pdf")).not.toHaveAttribute("href", /plantilla=/);
  });

  test("la ruta vieja /postular redirige a la pestaña y conserva los parámetros", async ({
    page,
  }) => {
    await loginAsSecondUser(page);
    await page.goto(`/jobs/${jobId}/postular?plantilla=compacta`);
    await expect(page).toHaveURL(new RegExp(`/jobs/${jobId}\\?.*tab=postularme`));
    await expect(page).toHaveURL(/[?&]plantilla=compacta/);
    await expect(page.getByTestId("plantilla-compacta")).toHaveAttribute("aria-current", "true");

    const sinParametros = await page.goto(`/jobs/${jobId}/postular`);
    expect(sinParametros?.status()).toBe(200);
    await expect(page).toHaveURL(new RegExp(`/jobs/${jobId}\\?tab=postularme$`));

    const noExiste = await page.goto("/jobs/00000000-0000-4000-8000-000000000000/postular");
    expect(noExiste?.status()).toBe(404);
    const noEsId = await page.goto("/jobs/no-es-un-id/postular");
    expect(noEsId?.status()).toBe(404);
  });

  test("a 390 px el botón fijo de salida no pisa ni tapa lo último del panel", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await loginAsSecondUser(page);
    await page.goto(`/jobs/${jobId}?tab=postularme`);
    const barra = page.getByTestId("salida-cel");
    await expect(barra).toBeVisible();
    // Un solo «Ir a postularme» a la vista: el de la barra fija
    const salida = page.getByRole("link", { name: /Ir a postularme/ }).filter({ visible: true });
    await expect(salida).toHaveCount(1);
    await expect(salida).toHaveAttribute("href", AVISO);

    // Al final de la página, lo último del panel queda por encima de la barra
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const caja = (await barra.boundingBox())!;
    const ultimo = page.getByTestId("salida-indicacion");
    await expect(ultimo).toBeInViewport();
    const u = (await ultimo.boundingBox())!;
    expect(u.y + u.height).toBeLessThanOrEqual(caja.y + 1);
    // Los botones y links de descarga no quedan debajo de la barra en ningún momento: se pueden tocar
    const pdf = page.getByTestId("descargar-base-pdf");
    await pdf.scrollIntoViewIfNeeded();
    const p = (await pdf.boundingBox())!;
    const barra2 = (await barra.boundingBox())!;
    expect(p.y + p.height <= barra2.y || p.y >= barra2.y + barra2.height).toBe(true);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    const { violations } = await axeSummary(page);
    expect(violations).toEqual([]);
  });
});
