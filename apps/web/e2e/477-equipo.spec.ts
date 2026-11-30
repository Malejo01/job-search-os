import { expect, test } from "@playwright/test";
import { login, loginAsSecondUser } from "./helpers";
import { ensureOffUser, loginAsOffUser } from "./voz-helpers";

/**
 * Flujo 477 (R35-06): el panel de equipo `/equipo`, de solo lectura. Lo ve quien ve `/recorrido` (admins y
 * testers); el resto recibe el 404. La persona B es tester en local; la A y la persona sin rol (`OFF_USER`) no.
 *
 * Tester: ve los cuatro bloques y ningún formulario ni botón de acción (solo links: los filtros del informe, el
 * resto es navegación). No se verifican números exactos, solo estructura. Sin red, datos inventados.
 */
test.describe("Flujo 477: panel de equipo", () => {
  test("el tester ve los cuatro bloques, sin formularios ni botones de acción", async ({
    page,
  }) => {
    await loginAsSecondUser(page);
    const response = await page.goto("/equipo");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Equipo");

    const root = page.getByTestId("equipo");
    for (const id of ["equipo-cobertura", "equipo-uso", "equipo-informe", "equipo-cambios"]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    // Cobertura: las carreras de la beta, en modo lectura y diciendo si están abiertas
    await expect(page.getByTestId("cobertura-lista")).toHaveAttribute("data-modo", "lectura");
    expect(await page.getByTestId("cobertura-carrera").count()).toBeGreaterThan(0);
    // Cobertura abierta/cerrada solo si se pudo leer la lista
    const aperturas = await page.getByTestId("cobertura-apertura").count();
    if (aperturas > 0) {
      expect(aperturas).toBe(await page.getByTestId("cobertura-carrera").count());
    }

    // Solo lectura: nada que envíe ni modifique
    await expect(root.locator("form")).toHaveCount(0);
    await expect(root.locator("button")).toHaveCount(0);
    await expect(root.locator("[formaction]")).toHaveCount(0);
    await expect(root.locator('input:not([type="hidden"]), select, textarea')).toHaveCount(0);

    // Nada que no deba verse: emails, dólares, variables
    const text = await root.innerText();
    expect(text).not.toContain("@");
    expect(text).not.toMatch(/USD/);
    expect(text).not.toContain("process.env");
  });

  test("el informe filtra por estado con links y un estado desconocido cae en «todos»", async ({
    page,
  }) => {
    await loginAsSecondUser(page);
    await page.goto("/equipo");
    const total = await page.getByTestId("equipo-punto").count();
    expect(total).toBe(159);
    await expect(page.getByTestId("equipo-informe-cuenta")).toContainText("159 de 159");

    await page.getByTestId("equipo-filtro-parcial").click();
    await expect(page).toHaveURL(/\/equipo\?estado=parcial/);
    const parciales = page.getByTestId("equipo-punto");
    const n = await parciales.count();
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(159);
    for (let i = 0; i < n; i++) {
      await expect(parciales.nth(i)).toHaveAttribute("data-estado", "parcial");
    }
    await expect(page.getByTestId("equipo-filtro-parcial")).toHaveAttribute("aria-current", "true");

    await page.goto("/equipo?estado=cualquier-cosa");
    expect(await page.getByTestId("equipo-punto").count()).toBe(159);
  });

  test("«Equipo» está en el menú del tester, al lado de «Recorrido»", async ({ page }) => {
    await loginAsSecondUser(page);
    await page.goto("/settings/perfil");
    const mas = page.getByTestId("mas");
    await expect(mas.getByRole("link", { name: /^Recorrido/ })).toBeVisible();
    const equipo = mas.getByRole("link", { name: /^Equipo/ });
    await expect(equipo).toBeVisible();
    await expect(equipo).toHaveAttribute("href", "/equipo");
  });

  test("la persona A (sin rol en local) no entra: 404", async ({ page }) => {
    await login(page);
    const response = await page.goto("/equipo");
    expect(response?.status()).toBe(404);
    await expect(page.getByTestId("equipo")).toHaveCount(0);
    await page.goto("/settings/perfil");
    await expect(page.getByTestId("mas").getByRole("link", { name: /^Equipo/ })).toHaveCount(0);
  });

  test("una cuenta sin rol no entra: 404 y sin el link en el menú", async ({ page }) => {
    await ensureOffUser();
    await loginAsOffUser(page);
    const response = await page.goto("/equipo");
    expect(response?.status()).toBe(404);
    await expect(page.getByTestId("equipo")).toHaveCount(0);
    await page.goto("/settings/perfil");
    await expect(page.getByTestId("mas").getByRole("link", { name: /^Equipo/ })).toHaveCount(0);
  });

  test("sin sesión va al login", async ({ page }) => {
    await page.goto("/equipo");
    await expect(page).toHaveURL(/\/login/);
  });
});
