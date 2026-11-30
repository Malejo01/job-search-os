import { expect, test } from "@playwright/test";
import { ensureSecondUser, loginAsSecondUser, removeSecondUser } from "./helpers";

/**
 * Flujo 478 (R35-07): `/recorrido` al día. El bloque «Tu informe» (159 puntos) filtra por estado con links y cada
 * punto lleva a su pantalla; las pantallas con puntos dicen «Revisada en tu informe del 26/11»; las seis tareas
 * nuevas van en el orden del plan; y las pantallas nuevas (oferta con pestañas, editor del CV, mercado y equipo)
 * están en la lista. La persona B es tester en local. Sin red, datos inventados.
 */
test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  await ensureSecondUser();
});
test.afterAll(async () => {
  await removeSecondUser();
});

test("«Tu informe» muestra las cuentas y, sin elegir un estado, no vuelca la lista", async ({
  page,
}) => {
  await loginAsSecondUser(page);
  await page.goto("/recorrido");
  const bloque = page.getByTestId("recorrido-tu-informe");
  await expect(bloque).toBeVisible();
  await expect(bloque.getByRole("heading", { level: 2, name: "Tu informe" })).toBeVisible();
  await expect(page.getByTestId("tu-informe-resumen")).toContainText("quedaron hechos");
  await expect(page.getByTestId("tu-informe-resumen")).toContainText("para después de abrir");
  await expect(page.getByTestId("tu-informe-punto")).toHaveCount(0);
  await expect(page.getByTestId("tu-informe-filtro-todos")).toContainText("(159)");
});

test("filtrar por estado muestra solo esos puntos y cada uno lleva a su pantalla", async ({
  page,
}) => {
  await loginAsSecondUser(page);
  await page.goto("/recorrido");
  await page.getByTestId("tu-informe-filtro-parcial").click();
  await expect(page).toHaveURL(/\/recorrido\?estado=parcial/);
  await expect(page.getByTestId("tu-informe-filtro-parcial")).toHaveAttribute(
    "aria-current",
    "true",
  );

  const puntos = page.getByTestId("tu-informe-punto");
  const n = await puntos.count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(159);
  for (let i = 0; i < n; i++) {
    await expect(puntos.nth(i)).toHaveAttribute("data-estado", "parcial");
  }
  await expect(page.getByTestId("tu-informe-cuenta")).toContainText(`${n} de 159`);

  // Un punto con pantalla: su link va a una ruta de la app y esa ruta responde
  const ver = page.getByTestId("tu-informe-ver").first();
  const href = await ver.getAttribute("href");
  expect(href).toMatch(/^\/[a-z]/);
  await ver.click();
  await expect(page).toHaveURL(new RegExp(`${href}(\\?|$|/)`));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("«todos» muestra los 159 y un estado inventado cae en «todos»", async ({ page }) => {
  await loginAsSecondUser(page);
  await page.goto("/recorrido?estado=todos");
  await expect(page.getByTestId("tu-informe-punto")).toHaveCount(159);
  await page.goto("/recorrido?estado=cualquier-cosa");
  await expect(page.getByTestId("tu-informe-punto")).toHaveCount(159);
  // Los que tienen una diferencia están marcados
  await page.getByTestId("tu-informe-filtro-hecho_diferencia").click();
  const puntos = page.getByTestId("tu-informe-punto");
  expect(await puntos.count()).toBeGreaterThan(0);
  await expect(puntos.first()).toContainText("Con una diferencia");
});

test("las pantallas con puntos del informe dicen «Revisada en tu informe del 26/11»", async ({
  page,
}) => {
  await loginAsSecondUser(page);
  await page.goto("/recorrido");
  // El listado de ofertas tiene puntos del informe; el texto no suma elementos de lista a la tarjeta
  const lista = page.getByTestId("recorrido-match-lista");
  await expect(lista.getByTestId("recorrido-revisada")).toHaveText(
    /Revisada en tu informe del 26\/11/,
  );
});

test("las seis tareas nuevas van en el orden del plan, con su link", async ({ page }) => {
  await loginAsSecondUser(page);
  await page.goto("/recorrido");
  const tareas = page.getByTestId("recorrido-tareas").locator("ol > li");
  await expect(tareas).toHaveCount(6);
  await expect(tareas.nth(0)).toContainText("detalle de una oferta");
  await expect(tareas.nth(1)).toContainText("CV por los dos caminos");
  await expect(tareas.nth(2)).toContainText("mercado y el panel de equipo");
  await expect(tareas.nth(3)).toContainText("Calibrá la evaluación nueva");
  await expect(tareas.nth(4)).toContainText("alertas de Computrabajo");
  await expect(tareas.nth(5)).toContainText("5 personas del ensayo");
  await expect(tareas.nth(2).getByRole("link", { name: "Ir al equipo" })).toHaveAttribute(
    "href",
    "/equipo",
  );
  await expect(tareas.nth(2).getByRole("link", { name: "Ir al mercado" })).toHaveAttribute(
    "href",
    "/market",
  );
});

test("las pantallas nuevas están en el recorrido", async ({ page }) => {
  await loginAsSecondUser(page);
  await page.goto("/recorrido");
  for (const [id, titulo] of [
    ["match-pestanas", "Oferta con pestañas"],
    ["cv-editor", "Editor del CV y plantillas"],
    ["mercado", "Mercado"],
    ["equipo", "Panel de equipo"],
  ] as const) {
    const card = page.getByTestId(`recorrido-${id}`);
    await expect(card).toBeVisible();
    await expect(card.getByRole("heading", { level: 3, name: titulo })).toBeVisible();
    await expect(card.getByRole("link", { name: /Abrir/ })).toBeVisible();
  }
  await expect(
    page.getByTestId("recorrido-equipo").getByRole("link", { name: /Abrir/ }),
  ).toHaveAttribute("href", "/equipo");
});
