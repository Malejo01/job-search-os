import * as s from "@job-search-os/db/schema";
import { expect, test } from "@playwright/test";
import { eq, inArray, sql } from "drizzle-orm";
import { E2E_USER_ID, deleteSeededPublicJobs, login, ownerDb } from "./helpers";

/**
 * Flujo 476 (R35-04): los gráficos de `/market`. Cinco bloques con SVG armado en el servidor: cifras, ranking de
 * habilidades, dona de modalidad, barra apilada al 100 % de «desde dónde» y rango de sueldos. Cada uno con su
 * descripción, su SVG con título y descripción, el número en texto y «Ver como tabla».
 *
 * Se siembran 12 avisos ficticios de QA (el servidor de los e2e lee el pool sin caché). Como otros specs pueden
 * dejar avisos en el mismo pool, los números exactos no se verifican: sí la estructura y que los porcentajes de la
 * dona y de la barra sumen 100. «Con menos de 10 avisos» usa una carrera que nadie siembra y se salta si el pool
 * local ya tiene 10 o más. Sin red, datos inventados.
 */
test.describe.configure({ mode: "serial" });

const GRAFICOS = ["cifras", "habilidades", "modalidad", "origen", "sueldos"] as const;

test.describe("Flujo 476: gráficos del mercado", () => {
  const tag = Date.now();
  let original: { targetRole: string | null; targetRoles: string[] } | null = null;
  let poolSinGraficos = 0;

  async function setRole(role: string) {
    const { db, close } = ownerDb();
    try {
      await db
        .update(s.profiles)
        .set({ targetRole: role, targetRoles: [role] })
        .where(eq(s.profiles.userId, E2E_USER_ID));
    } finally {
      await close();
    }
  }

  test.beforeAll(async () => {
    const { db, close } = ownerDb();
    try {
      const [profile] = await db
        .select({ targetRole: s.profiles.targetRole, targetRoles: s.profiles.targetRoles })
        .from(s.profiles)
        .where(eq(s.profiles.userId, E2E_USER_ID));
      if (!profile) throw new Error("el usuario e2e necesita perfil");
      original = profile;

      // Pool vigente de la carrera «sin gráficos»
      const [row] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(s.publicJobs)
        .where(
          sql`${s.publicJobs.roleHints} @> ARRAY['ux_ui']::text[] AND ${s.publicJobs.dedupOfId} IS NULL AND ${s.publicJobs.lastSeenAt} >= now() - interval '7 days'`,
        );
      poolSinGraficos = row?.n ?? 0;

      const now = new Date();
      const known = await db
        .select({ id: s.skills.id, slug: s.skills.slug })
        .from(s.skills)
        .where(inArray(s.skills.slug, ["testing", "sql"]));
      const skillId = new Map(known.map((k) => [k.slug, k.id]));
      if (skillId.size !== 2) throw new Error("faltan skills de la taxonomía en la base e2e");
      const modalities = [
        "remoto",
        "hibrido",
        "presencial",
        "remoto",
        "desconocida",
        "remoto",
      ] as const;
      for (let i = 0; i < 12; i++) {
        const title = `Oferta Ficticia qa ${tag} ${i}`;
        const url = `https://example.com/e2e-pool/${tag}/${i}-qa`;
        const [row] = await db
          .insert(s.publicJobs)
          .values({
            sourceKind: i % 2 === 0 ? "remoteok" : "jobicy",
            // Mismo prefijo que usa la limpieza de helpers.ts
            externalId: `e2e-pool-${tag}-qa-${i}`,
            sourceName: i % 2 === 0 ? "Remote OK" : "Jobicy",
            sourceUrl: url,
            canonicalUrl: url,
            title,
            titleNormalized: title.toLowerCase(),
            companyRaw: `Empresa Ficticia ${i}`,
            companyNormalized: `empresa ficticia ${i}`,
            locationRaw: "Remoto",
            countriesAllowed: i % 3 === 0 ? ["AR"] : i % 3 === 1 ? ["US"] : null,
            modality: modalities[i % modalities.length],
            seniority: "Junior",
            salaryOriginalMin: 1000 + i * 50,
            salaryOriginalMax: 1500 + i * 50,
            salaryOriginalCurrency: "USD",
            salaryOriginalPeriod: "mensual",
            jdText: `Descripción ficticia ${i} (${tag}).`,
            jdHash: `e2e-pool-${tag}-qa-${i}`,
            roleHints: ["qa"],
            postedAt: now,
            firstSeenAt: now,
            lastSeenAt: now,
          })
          .returning({ id: s.publicJobs.id });
        // Sin habilidades en los avisos no hay ranking: el bloque dice «sin datos» y no dibuja nada
        await db.insert(s.publicJobSkills).values([
          { publicJobId: row!.id, skillId: skillId.get("testing")!, isMust: true },
          { publicJobId: row!.id, skillId: skillId.get("sql")!, isMust: i % 2 === 0 },
        ]);
      }
    } finally {
      await close();
    }
    await setRole("qa");
  });

  test.afterAll(async () => {
    await deleteSeededPublicJobs(tag).catch(() => {});
    if (!original) return;
    const { db, close } = ownerDb();
    try {
      await db
        .update(s.profiles)
        .set({ targetRole: original.targetRole, targetRoles: original.targetRoles })
        .where(eq(s.profiles.userId, E2E_USER_ID))
        .catch(() => {});
    } finally {
      await close();
    }
  });

  test("con datos: los cinco gráficos, cada uno con su descripción, su tabla y sus números en texto", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/market");
    await expect(page.getByTestId("market-pocos")).toHaveCount(0);

    for (const id of GRAFICOS) {
      const figure = page.getByTestId(`grafico-${id}`);
      await expect(figure).toBeVisible();
      await expect(figure.locator("figcaption")).not.toBeEmpty();
      const summary = figure.getByText("Ver como tabla");
      await expect(summary).toBeVisible();
      await summary.click();
      const table = figure.locator("table");
      await expect(table).toBeVisible();
      expect(await table.locator("tbody tr").count()).toBeGreaterThan(0);
      await expect(table.locator("th[scope=col]").first()).toBeVisible();
    }

    // SVG con título y descripción donde el gráfico es una sola imagen
    for (const [id, titulo] of [
      ["modalidad", "dona"],
      ["origen", "barra"],
    ] as const) {
      const svg = page.getByTestId(`grafico-${id}`).locator('svg[role="img"]');
      await expect(svg).toHaveCount(1);
      await expect(svg.locator("title")).toHaveAttribute("id", `${titulo}-t`);
      await expect(svg.locator("desc")).toHaveAttribute("id", `${titulo}-d`);
      await expect(svg).toHaveAttribute("aria-labelledby", `${titulo}-t ${titulo}-d`);
    }

    // Cifras: los tres números con su texto
    const cifras = page.getByTestId("grafico-cifras");
    await expect(cifras).toContainText("ofertas vigentes");
    await expect(cifras).toContainText("las podés tomar desde tu país");
    await expect(cifras).toContainText("son para quien empieza");

    // Dona y barra: cada parte con su etiqueta y el porcentaje, y los porcentajes suman 100
    for (const id of ["modalidad", "origen"] as const) {
      const rows = page.getByTestId(`grafico-${id}`).locator("tbody tr");
      const n = await rows.count();
      let total = 0;
      for (let i = 0; i < n; i++) {
        const text = await rows.nth(i).locator("td").last().innerText();
        total += Number(text.replace(/[^\d]/g, ""));
      }
      expect(total, `los porcentajes de ${id} suman 100`).toBe(100);
    }
    await expect(page.getByTestId("grafico-modalidad")).toContainText("Remoto");
    await expect(page.getByTestId("grafico-origen")).toContainText(
      "Podés postularte desde tu país",
    );

    // Ranking: filas con su número en texto y una sola barra decorativa que no se anuncia
    const filas = page
      .getByTestId("grafico-habilidades")
      .getByRole("listitem")
      .filter({ hasText: /· \d+ de \d+ ofertas \(\d+ %\) · (Ya la tenés|No la tenés) cargada/ });
    await expect(filas.first()).toBeVisible();
    expect(await filas.count()).toBeLessThanOrEqual(8);
    await expect(filas.first().locator('[aria-hidden="true"]')).toHaveCount(1);

    // Sueldos: rango en la moneda original, con desde, mediana y hasta en texto
    const sueldos = page.getByTestId("grafico-sueldos");
    await expect(sueldos).toContainText("USD");
    await expect(sueldos).toContainText("mediana");
  });

  test("la animación de entrada respeta prefers-reduced-motion: los gráficos quedan completos", async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    try {
      await login(page);
      await page.goto("/market");
      const figure = page.getByTestId("grafico-modalidad");
      await expect(figure).toBeVisible();
      // El segundo hijo de la figura es el envoltorio de la entrada (el primero es la descripción)
      const opacity = await figure.evaluate((el) => getComputedStyle(el.children[1]!).opacity);
      expect(opacity).toBe("1");
    } finally {
      await context.close();
    }
  });

  test("sin JavaScript los gráficos se ven completos, con sus tablas desplegables", async ({
    browser,
  }) => {
    const withJs = await browser.newContext();
    const loginPage = await withJs.newPage();
    await login(loginPage);
    const state = await withJs.storageState();
    await withJs.close();

    const context = await browser.newContext({ javaScriptEnabled: false, storageState: state });
    const page = await context.newPage();
    try {
      await page.goto("/market");
      for (const id of GRAFICOS) {
        await expect(page.getByTestId(`grafico-${id}`)).toBeVisible();
      }
      await expect(
        page.getByTestId("grafico-modalidad").locator("svg circle").first(),
      ).toBeVisible();
      // El `<details>` abre sin JavaScript
      const figure = page.getByTestId("grafico-origen");
      await figure.getByText("Ver como tabla").click();
      await expect(figure.locator("table")).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test("con menos de 10 avisos no hay gráficos: queda el texto de siempre", async ({ page }) => {
    test.skip(poolSinGraficos >= 10, "el pool local ya tiene 10 avisos o más de esta carrera");
    await setRole("ux_ui");
    await login(page);
    await page.goto("/market");
    const vacio = page.getByTestId("market-vacio");
    if ((await vacio.count()) > 0) {
      await expect(vacio).toBeVisible();
      return;
    }
    await expect(page.getByTestId("market-pocos")).toContainText("menos de 10 avisos");
    await expect(page.locator('[data-testid^="grafico-"]')).toHaveCount(0);
    await expect(page.getByTestId("market-ofertas")).toContainText("las podés tomar desde tu país");
    await expect(page.getByTestId("market-ofertas")).toContainText("son para quien empieza");
  });
});
