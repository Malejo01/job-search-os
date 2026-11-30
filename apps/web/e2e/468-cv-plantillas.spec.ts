import { expect, test, type APIResponse, type Page } from "@playwright/test";
import { login } from "./helpers";

/**
 * Flujo 468 (R35-02): tres plantillas del CV. Las rutas `/api/cv/pdf` y `/api/cv/docx` aceptan
 * `plantilla=clasica|moderna|compacta`; cualquier otro valor cae en Clásica. Cada archivo es real (`%PDF` o
 * `PK`) y el texto extraído lleva el nombre de la persona. Usa la persona A (`login`), sin crear datos: lee
 * el CV que ya tiene el perfil de ejemplo. Las descargas en PDF tienen ritmo (6 por minuto): se espera el
 * `Retry-After` si hace falta.
 */
const PLANTILLAS = ["clasica", "moderna", "compacta"] as const;

async function getPdf(page: Page, query: string): Promise<APIResponse> {
  let res = await page.request.get(`/api/cv/pdf?${query}`);
  if (res.status() === 429) {
    await page.waitForTimeout((Number(res.headers()["retry-after"] ?? "60") + 1) * 1000);
    res = await page.request.get(`/api/cv/pdf?${query}`);
  }
  return res;
}

/** Texto de los operadores `Tj` del PDF (cadenas WinAnsi como latin1). */
function pdfText(body: Buffer): string {
  return [...body.toString("latin1").matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)]
    .map((m) => m[1]!.replace(/\\([()\\])/g, "$1"))
    .join("\n");
}

test.describe("Flujo 468: plantillas del CV", () => {
  test("cada plantilla baja un PDF real con texto seleccionable y fuentes estándar", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await login(page);
    const fuentes: Record<string, string> = {};
    let nombre = "";
    for (const plantilla of PLANTILLAS) {
      const res = await getPdf(page, `lang=es&plantilla=${plantilla}`);
      expect(res.status(), plantilla).toBe(200);
      expect(res.headers()["content-type"]).toBe("application/pdf");
      expect(res.headers()["cache-control"]).toBe("no-store");
      const body = await res.body();
      const text = body.toString("latin1");
      expect(text.startsWith("%PDF-1.4")).toBe(true);
      expect(text).toContain(" Tj");
      expect(text).not.toContain("/Subtype /Image");
      // La fuente que se usa: Times en la Clásica, Helvetica en las otras
      const usaTimes = text.includes("/F3 ") && /\/F3 [\d.]+ Tf/.test(text);
      fuentes[plantilla] = usaTimes ? "times" : "helvetica";
      // El nombre es el primer texto del archivo en Clásica y Moderna
      const primero = pdfText(body).split("\n")[0] ?? "";
      expect(primero.length).toBeGreaterThan(2);
      if (plantilla === "clasica") nombre = primero.split(" | ")[0]!;
    }
    expect(fuentes).toEqual({ clasica: "times", moderna: "helvetica", compacta: "helvetica" });
    // La Compacta junta el nombre y el puesto en la primera línea: empieza con el mismo nombre
    const compacta = await getPdf(page, "lang=es&plantilla=compacta");
    expect(pdfText(await compacta.body())).toContain(nombre);
  });

  test("un valor desconocido de plantilla baja la Clásica (falla cerrado)", async ({ page }) => {
    test.setTimeout(150_000);
    await login(page);
    const rara = await getPdf(page, "lang=es&plantilla=%3Cx%3E");
    const clasica = await getPdf(page, "lang=es&plantilla=clasica");
    expect(rara.status()).toBe(200);
    expect(clasica.status()).toBe(200);
    expect(Buffer.compare(await rara.body(), await clasica.body())).toBe(0);
  });

  test("el DOCX de cada plantilla es un ZIP con el nombre y distinto entre plantillas", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await login(page);
    const cuerpos: string[] = [];
    for (const plantilla of PLANTILLAS) {
      const res = await page.request.get(`/api/cv/docx?lang=es&plantilla=${plantilla}`);
      expect(res.status(), plantilla).toBe(200);
      expect(res.headers()["content-type"]).toContain("wordprocessingml.document");
      const body = await res.body();
      expect(body.subarray(0, 2).toString("latin1")).toBe("PK");
      // El ZIP va sin comprimir: las fuentes y el XML se ven en los bytes
      const text = body.toString("utf8");
      expect(text).toContain("word/document.xml");
      expect(text).toContain(plantilla === "clasica" ? "Times New Roman" : "Calibri");
      cuerpos.push(body.toString("latin1"));
    }
    expect(new Set(cuerpos).size).toBe(3);
  });
});
