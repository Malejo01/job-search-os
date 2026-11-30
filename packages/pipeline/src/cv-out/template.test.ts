import { describe, expect, it } from "vitest";
import { docxXmlToText } from "../cv/docx-text";
import { buildCvDocx, cvCrc32 } from "./docx";
import { buildCvDocument, type CvDocument, type CvSourceData } from "./model";
import { buildCvPdf } from "./pdf";
import { layoutCvPdf } from "./pdf-layout";
import { charWidth, textWidth, winAnsiChar } from "./pdf-text";
import { CV_TEMPLATE_IDS, cvTemplate, parseCvTemplate, type CvTemplateId } from "./template";

const MM = 72 / 25.4;

const base: CvSourceData = {
  displayName: "Muñoz Núñez Ficticia",
  email: "persona@example.com",
  city: "Ciudad A",
  country: "País A",
  links: { linkedin: "https://linkedin.example.com/in/persona-ficticia" },
  headline: "Analista de datos ¿y más?",
  summary: "Analista con experiencia en reportes y tableros, ¡siempre con ñ y acentos!",
  skills: [
    { name: "SQL", category: "Datos" },
    { name: "Python", category: "Datos" },
    { name: "Excel", category: "Herramientas" },
  ],
  languages: [{ name: "Inglés", level: "B2" }],
  achievements: [],
  history: [
    {
      kind: "trabajo",
      organization: "Empresa A",
      title: "Analista",
      startMonth: "2021-03",
      endMonth: null,
      bullets: ["Armé reportes en SQL para 12 sucursales", "Bajé el cierre un 30%"],
    },
    {
      kind: "educacion",
      organization: "Universidad A",
      title: "Licenciatura en Estadística",
      startMonth: "2015-03",
      endMonth: "2019-12",
      bullets: [],
    },
  ],
};

/** CV ejemplo largo (todo ficticio): 4 trabajos de 4 viñetas, una carrera y habilidades. */
const longData: CvSourceData = {
  ...base,
  history: [
    ...Array.from({ length: 4 }, (_, i) => ({
      kind: "trabajo" as const,
      organization: `Empresa ${String.fromCharCode(65 + i)}`,
      title: `Analista nivel ${i + 1}`,
      startMonth: `${2012 + i * 2}-03`,
      endMonth: i === 3 ? null : `${2014 + i * 2}-02`,
      bullets: Array.from(
        { length: 4 },
        (__, j) =>
          `Tarea ${j + 1}: armé reportes de ventas por sucursal y los presenté cada semana`,
      ),
    })),
    {
      kind: "educacion" as const,
      organization: "Universidad A",
      title: "Licenciatura en Estadística",
      startMonth: "2008-03",
      endMonth: "2012-12",
      bullets: [],
    },
  ],
};

const doc = (data: Partial<CvSourceData> = {}): CvDocument =>
  buildCvDocument({ ...base, ...data }, { lang: "es" });

const bin = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => String.fromCharCode(b)).join("");

/** Texto del PDF en orden de aparición en el flujo (como lo lee un extractor): [texto, x, y]. */
function runs(bytes: Uint8Array): { text: string; x: number; y: number }[] {
  const s = bin(bytes);
  const out: { text: string; x: number; y: number }[] = [];
  for (const m of s.matchAll(/1 0 0 1 ([\d.-]+) ([\d.-]+) Tm\n\(((?:\\.|[^\\)])*)\) Tj/g)) {
    out.push({
      x: Number(m[1]),
      y: Number(m[2]),
      text: m[3]!
        .replace(/\\([()\\])/g, "$1")
        .split("")
        .map((c) => winAnsiChar(c.charCodeAt(0)))
        .join(""),
    });
  }
  return out;
}

function readZip(bytes: Uint8Array): Map<string, string> {
  const dec = new TextDecoder();
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = bytes.length - 22;
  const total = v.getUint16(eocd + 10, true);
  let pos = v.getUint32(eocd + 16, true);
  const out = new Map<string, string>();
  for (let i = 0; i < total; i++) {
    const crc = v.getUint32(pos + 16, true);
    const size = v.getUint32(pos + 24, true);
    const nameLen = v.getUint16(pos + 28, true);
    const offset = v.getUint32(pos + 42, true);
    const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    const start = offset + 30 + v.getUint16(offset + 26, true) + v.getUint16(offset + 28, true);
    const content = bytes.subarray(start, start + size);
    expect(cvCrc32(content)).toBe(crc);
    out.set(name, dec.decode(content));
    pos += 46 + nameLen;
  }
  return out;
}

describe("parseCvTemplate", () => {
  it("acepta las tres y cualquier otro valor cae en Clásica", () => {
    expect(CV_TEMPLATE_IDS).toEqual(["clasica", "moderna", "compacta"]);
    expect(parseCvTemplate("clasica")).toBe("clasica");
    expect(parseCvTemplate("moderna")).toBe("moderna");
    expect(parseCvTemplate("compacta")).toBe("compacta");
    for (const raw of [
      undefined,
      null,
      "",
      "MODERNA",
      "otra",
      "../etc",
      "moderna,compacta",
      3,
      {},
    ]) {
      expect(parseCvTemplate(raw)).toBe("clasica");
    }
  });

  it("las tres plantillas son distintas entre sí", () => {
    const sig = CV_TEMPLATE_IDS.map((id) => JSON.stringify(cvTemplate(id)));
    expect(new Set(sig).size).toBe(3);
  });
});

describe("métricas de Times", () => {
  it("las tablas tienen los 95 caracteres de ASCII y valores conocidos", () => {
    expect(charWidth(" ", "serif")).toBe(250);
    expect(charWidth("A", "serif")).toBe(722);
    expect(charWidth("a", "serif")).toBe(444);
    expect(charWidth("~", "serif")).toBe(541);
    expect(charWidth("~", "serif-bold")).toBe(520);
    expect(charWidth("W", "serif-bold")).toBe(1000);
    expect(charWidth("é", "serif")).toBe(charWidth("e", "serif"));
    expect(textWidth("AA", "serif", 10)).toBeCloseTo(14.44, 2);
  });
});

describe.each(CV_TEMPLATE_IDS)("plantilla %s (PDF)", (id: CvTemplateId) => {
  const t = cvTemplate(id);
  const d = doc();
  const r = buildCvPdf(d, id);
  const found = runs(r.bytes);
  const texts = found.map((x) => x.text);

  it("márgenes de 18 a 22 mm, cuerpo de 10 a 11 pt, sin color en el cuerpo", () => {
    expect(t.marginMm).toBeGreaterThanOrEqual(18);
    expect(t.marginMm).toBeLessThanOrEqual(22);
    expect(t.bodySize).toBeGreaterThanOrEqual(10);
    expect(t.bodySize).toBeLessThanOrEqual(11);
    const l = layoutCvPdf(d, id);
    expect(l.margin).toBeCloseTo(t.marginMm * MM, 1);
    const bodyLines = l.pages
      .flatMap((p) => p.lines)
      .filter((ln) => ln.size === t.bodySize && !ln.font.endsWith("bold"));
    expect(bodyLines.length).toBeGreaterThan(3);
    for (const ln of bodyLines) expect(ln.color).toBeUndefined();
    // el cuerpo es siempre negro
    expect(bin(r.bytes)).toContain("0 g");
  });

  it("texto extraíble en orden de lectura: nombre, puesto, contacto y secciones en orden", () => {
    const flat = texts.join("\n");
    expect(flat).toContain("Muñoz Núñez Ficticia");
    const at = (s: string) => flat.indexOf(s);
    const order = [
      at("Muñoz Núñez Ficticia"),
      at("Analista de datos"),
      at("persona@example.com"),
      at("Resumen"),
      at("Experiencia"),
      at("Armé reportes en SQL"),
      at("Educación"),
      at("Habilidades"),
      at("Idiomas"),
    ];
    for (const i of order) expect(i).toBeGreaterThanOrEqual(0);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("títulos de sección estándar, sin pasarlos a mayúsculas", () => {
    for (const title of ["Resumen", "Experiencia", "Educación", "Habilidades", "Idiomas"]) {
      expect(texts).toContain(title);
    }
  });

  it("una sola columna: ninguna línea comparte altura con otra y todo cabe entre márgenes", () => {
    const l = layoutCvPdf(d, id);
    for (const p of l.pages) {
      const ys = p.lines.map((ln) => Math.round(ln.baseline * 10));
      expect(new Set(ys).size).toBe(ys.length);
      for (const ln of p.lines) {
        expect(ln.x).toBeGreaterThanOrEqual(l.margin - 0.01);
        expect(ln.x + textWidth(ln.text, ln.font, ln.size)).toBeLessThanOrEqual(
          l.pageWidth - l.margin + 0.5,
        );
      }
    }
    // y lo mismo en los bytes: ningún par de textos con la misma altura
    const ys = found.map((x) => x.y.toFixed(2));
    expect(new Set(ys).size).toBe(ys.length);
  });

  it("acentos y eñes bien (WinAnsi) y sin reemplazos", () => {
    expect(texts.join("\n")).toContain("Muñoz Núñez Ficticia");
    expect(texts.join("\n")).toContain("¿y más?");
    expect(texts.join("\n")).toContain("¡siempre con ñ y acentos!");
    expect(r.substitutions).toEqual([]);
  });

  it("los links son anotaciones /Link tocables con su URI", () => {
    const s = bin(r.bytes);
    expect(s).toContain("/Subtype /Link");
    expect(s).toContain("/URI (https://linkedin.example.com/in/persona-ficticia)");
    expect(s).toContain("/URI (mailto:persona@example.com)");
    const l = layoutCvPdf(d, id);
    for (const k of l.pages.flatMap((p) => p.lines).flatMap((ln) => ln.links)) {
      expect(k.x).toBeGreaterThanOrEqual(l.margin - 0.01);
      expect(k.x + k.width).toBeLessThanOrEqual(l.pageWidth - l.margin + 0.5);
    }
  });

  it("fuentes estándar, sin imágenes, scripts ni compresión; determinista", () => {
    const s = bin(r.bytes);
    expect(s).toContain(`/BaseFont /${t.family === "serif" ? "Times-Roman" : "Helvetica"} `);
    expect(s).not.toMatch(/\/(Image|JavaScript|JS|OpenAction|Launch|EmbeddedFile|Filter)\b/);
    expect(Array.from(buildCvPdf(d, id).bytes)).toEqual(Array.from(r.bytes));
  });

  it("solo el nombre y los títulos llevan color, y solo si la plantilla tiene acento", () => {
    const l = layoutCvPdf(d, id);
    const colored = l.pages.flatMap((p) => p.lines).filter((ln) => ln.color !== undefined);
    if (t.accent === null) expect(colored).toEqual([]);
    else {
      expect(colored.length).toBeGreaterThan(0);
      for (const ln of colored) expect(ln.size).toBeGreaterThan(t.bodySize);
    }
  });
});

describe("las plantillas se distinguen", () => {
  it("Clásica usa Times, Moderna y Compacta usan Helvetica", () => {
    expect(cvTemplate("clasica").family).toBe("serif");
    expect(cvTemplate("moderna").family).toBe("sans");
    expect(cvTemplate("compacta").family).toBe("sans");
  });

  it("Moderna lleva línea gruesa y color de acento; Clásica, líneas finas sin color", () => {
    const m = layoutCvPdf(doc(), "moderna");
    const c = layoutCvPdf(doc(), "clasica");
    expect(m.pages[0]!.rules.some((x) => x.width >= 1.5)).toBe(true);
    expect(cvTemplate("moderna").accent).not.toBeNull();
    expect(c.pages[0]!.rules.length).toBeGreaterThan(0);
    expect(c.pages[0]!.rules.every((x) => x.width < 1.5)).toBe(true);
    expect(cvTemplate("clasica").accent).toBeNull();
  });

  it("Compacta junta nombre y puesto en una línea; las otras no", () => {
    const comp = layoutCvPdf(doc(), "compacta").pages[0]!.lines[0]!;
    expect(comp.text).toContain("Muñoz Núñez Ficticia");
    expect(comp.text).toContain("Analista de datos");
    const cla = layoutCvPdf(doc(), "clasica").pages[0]!.lines[0]!;
    expect(cla.text).not.toContain("Analista de datos");
  });

  it("Clásica centra el nombre", () => {
    const l = layoutCvPdf(doc(), "clasica");
    const first = l.pages[0]!.lines[0]!;
    const w = textWidth(first.text, first.font, first.size);
    expect(first.x).toBeGreaterThan(l.margin + 5);
    expect(first.x + w / 2).toBeCloseTo(l.pageWidth / 2, 0);
  });

  it("sin plantilla, el PDF es el de Clásica", () => {
    expect(Array.from(buildCvPdf(doc()).bytes)).toEqual(
      Array.from(buildCvPdf(doc(), "clasica").bytes),
    );
  });
});

describe("Compacta entra en una hoja", () => {
  it("el CV de ejemplo largo ocupa una sola página A4 en Compacta", () => {
    const d = buildCvDocument(longData, { lang: "es" });
    const r = buildCvPdf(d, "compacta");
    expect(r.pages).toBe(1);
    // y las otras dos pueden ocupar más: la Compacta es la que compacta
    expect(buildCvPdf(d, "clasica").pages).toBeGreaterThanOrEqual(r.pages);
    expect(buildCvPdf(d, "moderna").pages).toBeGreaterThanOrEqual(r.pages);
  });
});

describe.each(CV_TEMPLATE_IDS)("plantilla %s (DOCX)", (id: CvTemplateId) => {
  const t = cvTemplate(id);
  const d = doc();
  const files = readZip(buildCvDocx(d, id));
  const xml = files.get("word/document.xml")!;
  const styles = files.get("word/styles.xml")!;
  const rels = files.get("word/_rels/document.xml.rels")!;

  it("mismas partes de siempre y el texto se recupera en orden", () => {
    expect([...files.keys()].sort()).toEqual([
      "[Content_Types].xml",
      "_rels/.rels",
      "word/_rels/document.xml.rels",
      "word/document.xml",
      "word/styles.xml",
    ]);
    const r = docxXmlToText(xml);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const lines = r.value.split("\n");
    expect(lines.join("\n")).toContain("Muñoz Núñez Ficticia");
    for (const h of ["Resumen", "Experiencia", "Educación", "Habilidades", "Idiomas"]) {
      expect(lines).toContain(h);
    }
    expect(lines.indexOf("Experiencia")).toBeLessThan(lines.indexOf("Educación"));
  });

  it("una columna, sin tablas, imágenes, encabezados ni pies", () => {
    for (const tag of [
      "<w:tbl",
      "<w:cols",
      "<w:drawing",
      "<w:pict",
      "headerReference",
      "footerReference",
    ]) {
      expect(xml).not.toContain(tag);
    }
  });

  it("fuente, tamaño de cuerpo y márgenes de la plantilla", () => {
    const font = t.family === "serif" ? "Times New Roman" : "Calibri";
    expect(styles).toContain(`w:ascii="${font}"`);
    expect(styles).toContain(`<w:sz w:val="${t.bodySize * 2}"/>`);
    const twips = Math.round(t.marginMm * 56.6929);
    expect(xml).toContain(
      `w:top="${twips}" w:right="${twips}" w:bottom="${twips}" w:left="${twips}"`,
    );
  });

  it("el color de acento solo en nombre y títulos (no en el cuerpo)", () => {
    if (t.accent === null) {
      expect(styles).not.toContain("<w:color");
      expect(xml).not.toContain("<w:color");
    } else {
      const hex = t.accent
        .map((n) => n.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
      expect(styles).toContain(`<w:color w:val="${hex}"/>`);
      const normal = /<w:docDefaults>[\s\S]*?<\/w:docDefaults>/.exec(styles)![0];
      expect(normal).not.toContain("<w:color");
    }
  });

  it("los links son hipervínculos externos tocables", () => {
    expect(xml).toContain("<w:hyperlink");
    expect(rels).toContain('Target="https://linkedin.example.com/in/persona-ficticia"');
    expect(rels).toContain('Target="mailto:persona@example.com"');
    expect(rels.match(/TargetMode="External"/g)!.length).toBeGreaterThanOrEqual(2);
    // cada r:id usado existe en las relaciones
    for (const m of xml.matchAll(/<w:hyperlink r:id="(rId\d+)"/g)) {
      expect(rels).toContain(`Id="${m[1]}"`);
    }
    expect(xml).toContain(
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
    );
  });

  it("determinista", () => {
    expect(Array.from(buildCvDocx(d, id))).toEqual(Array.from(buildCvDocx(d, id)));
  });
});

describe("DOCX: adornos", () => {
  it("Moderna y Clásica llevan borde de párrafo como línea; Compacta junta nombre y puesto", () => {
    const part = (id: CvTemplateId, name: string) => readZip(buildCvDocx(doc(), id)).get(name)!;
    // Moderna: línea gruesa de color bajo el encabezado; Clásica: línea fina bajo cada título
    expect(part("moderna", "word/document.xml")).toContain('<w:bottom w:val="single" w:sz="14"');
    expect(part("clasica", "word/styles.xml")).toContain("<w:pBdr>");
    expect(part("compacta", "word/styles.xml")).toContain("<w:pBdr>");
    const x = readZip(buildCvDocx(doc(), "compacta")).get("word/document.xml")!;
    const r = docxXmlToText(x);
    expect(r.ok && r.value.split("\n")[0]).toContain("Muñoz Núñez Ficticia | Analista de datos");
  });

  it("sin plantilla, el DOCX es el de Clásica", () => {
    expect(Array.from(buildCvDocx(doc()))).toEqual(Array.from(buildCvDocx(doc(), "clasica")));
  });
});
