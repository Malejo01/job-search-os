import { expect, test, type Page } from "@playwright/test";
import { axeSummary } from "./axe-helpers";
import { createEvaluation, createJob, deleteJob, login } from "./helpers";

/**
 * Flujo 460 (R35-01): detalle de una oferta con encabezado fijo y cuatro pestañas en la URL
 * (`?tab=`). Cambiar con el mouse y con el teclado, entrar directo, sin JavaScript, a 390 px el
 * encabezado no tapa el contenido y antes de evaluar. Datos inventados, limpiados al final.
 */
const URL_AVISO = "https://www.empleos-empresa-a.example/ofertas/460";

test.describe("Flujo 460: detalle con pestañas", () => {
  let evaluada = "";
  let sinEvaluar = "";
  test.beforeAll(async () => {
    evaluada = await createJob({
      title: `E2E pestañas evaluada ${Date.now()}`,
      status: "evaluada",
      jdText: "Descripción ficticia de un aviso para la prueba de las pestañas del detalle.",
      canonicalUrl: URL_AVISO,
    });
    await createEvaluation(evaluada, { score: 7.5 });
    sinEvaluar = await createJob({
      title: `E2E pestañas sin evaluar ${Date.now()}`,
      status: "prefiltrada",
      jdText: "Descripción ficticia de un aviso todavía sin evaluar para la prueba.",
    });
  });
  test.afterAll(async () => {
    for (const id of [evaluada, sinEvaluar]) if (id) await deleteJob(id);
  });

  const tab = (page: Page, nombre: RegExp) => page.getByRole("tab", { name: nombre });

  test("con el mouse: cada pestaña cambia la URL y el panel; Resumen es la de entrada", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await login(page);
    await page.goto(`/jobs/${evaluada}`);
    await expect(page.getByRole("tablist")).toBeVisible();
    await expect(page.getByRole("tab")).toHaveCount(4);
    await expect(tab(page, /Resumen/)).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "tab-resumen");
    await expect(page.getByTestId("condiciones")).toBeVisible();
    // Un solo panel armado: lo de las otras pestañas no está en la página
    await expect(page.getByTestId("seccion-habilidades")).toHaveCount(0);
    await expect(page.getByTestId("seccion-preparar")).toHaveCount(0);

    await tab(page, /Habilidades/).click();
    await expect(page).toHaveURL(/[?&]tab=habilidades/);
    await expect(tab(page, /Habilidades/)).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("seccion-habilidades")).toBeVisible();
    await expect(page.getByTestId("condiciones")).toHaveCount(0);

    await tab(page, /Postularme/).click();
    await expect(page).toHaveURL(/[?&]tab=postularme/);
    await expect(page.getByTestId("seccion-preparar")).toBeVisible();

    // El «atrás» del navegador respeta la pestaña
    await page.goBack();
    await expect(page).toHaveURL(/[?&]tab=habilidades/);
    await expect(tab(page, /Habilidades/)).toHaveAttribute("aria-selected", "true");

    await tab(page, /Resumen/).click();
    await expect(page.getByTestId("condiciones")).toBeVisible();
    await expect(tab(page, /Resumen/)).toHaveAttribute("aria-selected", "true");
  });

  test("con el teclado: flechas, Inicio y Fin mueven el foco y la pestaña", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await login(page);
    await page.goto(`/jobs/${evaluada}`);
    await expect(tab(page, /Resumen/)).toHaveAttribute("aria-selected", "true");
    // Con JavaScript, una sola pestaña entra en el orden del Tab (la activa)
    await expect(tab(page, /Requisitos/)).toHaveAttribute("tabindex", "-1");

    await tab(page, /Resumen/).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/[?&]tab=requisitos/);
    await expect(tab(page, /Requisitos/)).toBeFocused();
    await expect(tab(page, /Requisitos/)).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("End");
    await expect(page).toHaveURL(/[?&]tab=postularme/);
    await expect(tab(page, /Postularme/)).toBeFocused();

    // Da la vuelta: desde la última, a la derecha vuelve a Resumen
    await page.keyboard.press("ArrowRight");
    await expect(tab(page, /Resumen/)).toHaveAttribute("aria-selected", "true");
    await expect(tab(page, /Resumen/)).toBeFocused();

    await page.keyboard.press("ArrowLeft");
    await expect(tab(page, /Postularme/)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Home");
    await expect(tab(page, /Resumen/)).toHaveAttribute("aria-selected", "true");
    // Otra tecla no mueve nada
    await page.keyboard.press("ArrowDown");
    await expect(tab(page, /Resumen/)).toBeFocused();
  });

  test("entrar directo con ?tab=requisitos; un valor desconocido cae en Resumen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await login(page);
    await page.goto(`/jobs/${evaluada}?tab=requisitos`);
    await expect(tab(page, /Requisitos/)).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("seccion-como-se-calculo")).toBeVisible();
    await expect(page.getByTestId("condiciones")).toHaveCount(0);
    // Quién valora la evaluación también está acá
    await expect(page.getByRole("group", { name: "¿Te sirve esta evaluación?" })).toBeVisible();

    await page.goto(`/jobs/${evaluada}?tab=cualquier-cosa`);
    await expect(tab(page, /Resumen/)).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("condiciones")).toBeVisible();
  });

  test("sin JavaScript las pestañas son links y funcionan igual", async ({ page, browser }) => {
    await login(page);
    const storageState = await page.context().storageState();
    const ctx = await browser.newContext({ storageState, javaScriptEnabled: false });
    try {
      const sinJs = await ctx.newPage();
      await sinJs.setViewportSize({ width: 1280, height: 800 });
      await sinJs.goto(`/jobs/${evaluada}`);
      await expect(sinJs.getByTestId("condiciones")).toBeVisible();
      // Sin JavaScript todas las pestañas se alcanzan con Tab
      await expect(tab(sinJs, /Habilidades/)).not.toHaveAttribute("tabindex", "-1");
      const link = tab(sinJs, /Habilidades/);
      await expect(link).toHaveAttribute("href", /tab=habilidades/);
      await link.click();
      await expect(sinJs).toHaveURL(/[?&]tab=habilidades/);
      await expect(sinJs.getByTestId("seccion-habilidades")).toBeVisible();
      await expect(tab(sinJs, /Habilidades/)).toHaveAttribute("aria-selected", "true");
    } finally {
      await ctx.close();
    }
  });

  test("a 390 px el encabezado no pasa de un cuarto de la pantalla y no tapa el contenido", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    await page.goto(`/jobs/${evaluada}`);
    const encabezado = page.getByTestId("detalle-encabezado");
    await expect(encabezado).toBeVisible();
    const caja = (await encabezado.boundingBox())!;
    expect(caja.height).toBeLessThanOrEqual(844 / 4);

    // El primer elemento del panel queda a la vista y por debajo del encabezado
    const primero = page.getByTestId("panel-resumen").locator(":scope > *").first();
    await expect(primero).toBeVisible();
    const panel = (await page.getByTestId("panel-resumen").boundingBox())!;
    expect(panel.y).toBeGreaterThanOrEqual(caja.y + caja.height - 1);
    await expect(page.getByTestId("condiciones")).toBeInViewport();

    // El botón de salida del celular queda fijo abajo (en el detalle no hay barra de navegación)
    const salida = page.getByTestId("salida-cel");
    await expect(salida).toBeVisible();
    const antes = (await salida.boundingBox())!;
    expect(antes.y + antes.height).toBeLessThanOrEqual(844);
    expect(antes.y).toBeGreaterThan(844 / 2);

    // Al scrollear se compacta a una línea y sigue arriba; el botón de salida no se movió
    await page.evaluate(() => {
      const spacer = document.createElement("div");
      spacer.style.height = "2400px";
      document.querySelector("article")?.append(spacer);
    });
    await page.mouse.wheel(0, 900);
    await expect(encabezado).toHaveAttribute("data-compacto", "true");
    const compacta = (await encabezado.boundingBox())!;
    expect(compacta.height).toBeLessThan(caja.height);
    expect(compacta.y).toBeLessThanOrEqual(1);
    const despues = (await salida.boundingBox())!;
    expect(Math.abs(despues.y - antes.y)).toBeLessThanOrEqual(1);
    // Sigue el puntaje en la línea compacta
    await expect(page.getByTestId("puntaje-compacto")).toBeVisible();

    // Y vuelve a la versión completa arriba de todo
    await page.mouse.wheel(0, -2000);
    await expect(encabezado).toHaveAttribute("data-compacto", "false");
  });

  test("a 390 px: sin scroll horizontal y axe sin violaciones en cada pestaña", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    for (const t of ["resumen", "requisitos", "habilidades", "postularme"]) {
      await page.goto(`/jobs/${evaluada}${t === "resumen" ? "" : `?tab=${t}`}`);
      await expect(page.getByTestId(`panel-${t}`)).toBeVisible();
      const { violations } = await axeSummary(page);
      expect(violations, `pestaña ${t}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      );
    }
  });

  test("encabezado completo: salida al aviso, «Ver el aviso original» y el sello", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await login(page);
    await page.goto(`/jobs/${evaluada}`);
    const encabezado = page.getByTestId("detalle-encabezado");
    await expect(encabezado.getByRole("heading", { level: 1 })).toContainText("E2E pestañas");
    const salida = encabezado.getByRole("link", { name: /Ir a postularme en/ });
    await expect(salida).toHaveAttribute("href", URL_AVISO);
    await expect(salida).toHaveAttribute("target", "_blank");
    await expect(encabezado.getByTestId("ver-aviso-original")).toHaveAttribute("href", URL_AVISO);
    await expect(encabezado.getByRole("button", { name: /Guardar/ })).toBeVisible();
    await expect(encabezado.locator('[aria-label^="puntaje "]')).toHaveCount(1);
    // El sello abre «Cómo calculamos la afinidad» (en el Resumen), con el panel en pantalla...
    const sello = encabezado.getByRole("link", { name: "Ver cómo calculamos la afinidad" });
    await sello.click();
    await expect(page.getByTestId("afinidad-detalle")).toHaveJSProperty("open", true);
    // ... y también desde otra pestaña: vuelve al Resumen con el panel abierto
    await page.goto(`/jobs/${evaluada}?tab=postularme`);
    await sello.click();
    await expect(tab(page, /Resumen/)).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/#composicion$/);
    await expect(page.getByTestId("afinidad-detalle")).toHaveJSProperty("open", true);
  });

  test("antes de evaluar: Requisitos dice «Sin evaluar» y ofrece «Evaluar esta oferta»", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await login(page);
    await page.goto(`/jobs/${sinEvaluar}`);
    // El número de la pestaña ya lo avisa
    await expect(tab(page, /Requisitos/)).toContainText("Sin evaluar");
    // Resumen: el bloque de siempre, con su botón
    await expect(page.getByTestId("antes-de-evaluar")).toBeVisible();
    await expect(page.getByTestId("como-encaja")).toHaveCount(0);

    await tab(page, /Requisitos/).click();
    await expect(page).toHaveURL(/[?&]tab=requisitos/);
    const antes = page.getByTestId("antes-de-evaluar");
    await expect(antes).toBeVisible();
    await expect(antes.getByRole("button", { name: "Evaluar esta oferta" })).toBeVisible();
    // Sin tabla, sin valoración ni «Cómo se calculó»
    await expect(page.getByTestId("seccion-requisitos")).toHaveCount(0);
    await expect(page.getByTestId("seccion-como-se-calculo")).toHaveCount(0);

    // Habilidades sin evaluar: no rompe y dice qué pasa
    await tab(page, /Habilidades/).click();
    await expect(page.getByTestId("seccion-habilidades")).toBeVisible();
  });
});
