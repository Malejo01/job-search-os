/**
 * DOCX del CV sin dependencias (C-25 / 100 §3.2): un ZIP sin comprimir (`stored`) con CRC-32 propio y el
 * WordprocessingML mínimo. Una columna, sin tablas, imágenes, encabezados ni pies; títulos estándar y
 * viñetas como párrafos con «•». Determinista: misma entrada, mismos bytes.
 */
import { foldCvText } from "./verify";
import type { CvDocument } from "./model";
import { cvTemplate, type CvTemplate, type CvTemplateId } from "./template";

const enc = new TextEncoder();

const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** CRC-32 (IEEE 802.3), el del ZIP. */
export function cvCrc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DOS_TIME = 0;
const DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01, para que el archivo sea determinista
const FLAG_UTF8 = 0x0800;

class Writer {
  private chunks: Uint8Array[] = [];
  length = 0;
  push(b: Uint8Array): void {
    this.chunks.push(b);
    this.length += b.length;
  }
  u16(n: number): void {
    this.push(Uint8Array.of(n & 0xff, (n >>> 8) & 0xff));
  }
  u32(n: number): void {
    this.push(Uint8Array.of(n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff));
  }
  bytes(): Uint8Array {
    const out = new Uint8Array(this.length);
    let at = 0;
    for (const c of this.chunks) {
      out.set(c, at);
      at += c.length;
    }
    return out;
  }
}

/** ZIP con las entradas sin comprimir. */
function zipStored(files: ReadonlyArray<{ name: string; data: Uint8Array }>): Uint8Array {
  const w = new Writer();
  const central = new Writer();
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = cvCrc32(f.data);
    const offset = w.length;
    w.u32(0x04034b50);
    w.u16(20);
    w.u16(FLAG_UTF8);
    w.u16(0);
    w.u16(DOS_TIME);
    w.u16(DOS_DATE);
    w.u32(crc);
    w.u32(f.data.length);
    w.u32(f.data.length);
    w.u16(name.length);
    w.u16(0);
    w.push(name);
    w.push(f.data);

    central.u32(0x02014b50);
    central.u16(20);
    central.u16(20);
    central.u16(FLAG_UTF8);
    central.u16(0);
    central.u16(DOS_TIME);
    central.u16(DOS_DATE);
    central.u32(crc);
    central.u32(f.data.length);
    central.u32(f.data.length);
    central.u16(name.length);
    central.u16(0);
    central.u16(0);
    central.u16(0);
    central.u16(0);
    central.u32(0);
    central.u32(offset);
    central.push(name);
  }
  const cdOffset = w.length;
  const cd = central.bytes();
  w.push(cd);
  w.u32(0x06054b50);
  w.u16(0);
  w.u16(0);
  w.u16(files.length);
  w.u16(files.length);
  w.u32(cd.length);
  w.u32(cdOffset);
  w.u16(0);
  return w.bytes();
}

const XML_INVALID_RE = new RegExp(
  // eslint-disable-next-line no-control-regex
  "[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\uFFFE\\uFFFF]",
  "g",
);

/** Escapa XML y saca los caracteres que WordprocessingML no admite. */
function esc(s: string): string {
  return s
    .replace(XML_INVALID_RE, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const OFFICE_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

/** Una URL o un email dentro del texto; el resto es texto común. */
const LINK_RE = /https?:\/\/[\x21-\x7e]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const TRAILING_PUNCT_RE = /[.,;:!?)\]}'"]+$/;

/** Enlaces del documento (hipervínculos externos), en orden de aparición y sin repetir. */
class Links {
  readonly targets: string[] = [];
  /** `rId` de un destino; el 1 es de los estilos. */
  idOf(url: string): string {
    let i = this.targets.indexOf(url);
    if (i < 0) {
      this.targets.push(url);
      i = this.targets.length - 1;
    }
    return `rId${i + 2}`;
  }
}

function run(text: string): string {
  return text === "" ? "" : `<w:r><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
}

/** El texto como corridas; las URL y los emails, como hipervínculos tocables. */
function runsOf(text: string, links: Links): string {
  let out = "";
  let at = 0;
  for (const m of text.matchAll(LINK_RE)) {
    const core = m[0].replace(TRAILING_PUNCT_RE, "");
    if (core === "") continue;
    const start = m.index ?? 0;
    const url = core.includes("@") && !/^https?:/i.test(core) ? `mailto:${core}` : core;
    out += run(text.slice(at, start));
    out += `<w:hyperlink r:id="${links.idOf(url)}" w:history="1">${run(core)}</w:hyperlink>`;
    at = start + core.length;
  }
  return out + run(text.slice(at));
}

type Rule = CvTemplate["headerRule"];

/** Borde inferior del párrafo como línea (fina o gruesa). */
function borderXml(rule: Rule, accent: CvTemplate["accent"]): string {
  if (rule === "none") return "";
  const sz = rule === "thick" ? 14 : 4;
  return `<w:pBdr><w:bottom w:val="single" w:sz="${sz}" w:space="1" w:color="${accent ? hex(accent) : "auto"}"/></w:pBdr>`;
}

function hex(c: readonly [number, number, number]): string {
  return c
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

function para(style: string, text: string, links: Links, extraPpr = ""): string {
  return `<w:p><w:pPr><w:pStyle w:val="${style}"/>${extraPpr}</w:pPr>${runsOf(text, links)}</w:p>`;
}

function documentXml(doc: CvDocument, t: CvTemplate, links: Links): string {
  const body: string[] = [];
  const inline = t.nameAndHeadlineInline && !!doc.name && !!doc.headline;
  const header: { style: string; text: string }[] = [];
  if (doc.name)
    header.push({ style: "Title", text: inline ? `${doc.name} | ${doc.headline}` : doc.name });
  if (doc.headline && !inline) header.push({ style: "Headline", text: doc.headline });
  if (doc.contact.length > 0) header.push({ style: "Contact", text: doc.contact.join(" | ") });
  header.forEach((h, i) => {
    // La línea del encabezado va bajo su último párrafo
    const last = i === header.length - 1;
    body.push(para(h.style, h.text, links, last ? borderXml(t.headerRule, t.accent) : ""));
  });
  for (const s of doc.sections) {
    body.push(para("Heading1", s.title, links));
    for (const b of s.blocks) {
      if (b.heading) body.push(para("Entry", b.heading, links));
      if (b.detail) body.push(para("Normal", b.detail, links));
      for (const bullet of b.bullets) body.push(para("Bullet", `• ${bullet}`, links));
    }
  }
  if (body.length === 0) body.push(para("Normal", "", links));
  const m = Math.round(t.marginMm * 56.6929);
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="${W_NS}" xmlns:r="${OFFICE_REL}"><w:body>` +
    body.join("") +
    `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${m}" w:right="${m}" w:bottom="${m}" w:left="${m}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>` +
    `</w:body></w:document>`
  );
}

const CONTENT_TYPES =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
  `<Default Extension="xml" ContentType="application/xml"/>` +
  `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
  `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
  `</Types>`;

const ROOT_RELS =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<Relationships xmlns="${REL_NS}"><Relationship Id="rId1" Type="${OFFICE_REL}/officeDocument" Target="word/document.xml"/></Relationships>`;

function documentRels(links: Links): string {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="${REL_NS}"><Relationship Id="rId1" Type="${OFFICE_REL}/styles" Target="styles.xml"/>` +
    links.targets
      .map(
        (url, i) =>
          `<Relationship Id="rId${i + 2}" Type="${OFFICE_REL}/hyperlink" Target="${esc(url)}" TargetMode="External"/>`,
      )
      .join("") +
    `</Relationships>`
  );
}

function style(id: string, name: string, rpr: string, ppr: string): string {
  return `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
}

/** Puntos a veinteavos de punto (twips). */
const tw = (pt: number): number => Math.round(pt * 20);
/** Puntos a medios puntos (el `w:sz` de Word). */
const hp = (pt: number): number => Math.round(pt * 2);

function stylesXml(t: CvTemplate): string {
  const font = t.family === "serif" ? "Times New Roman" : "Calibri";
  const jc = t.headerAlign === "center" ? `<w:jc w:val="center"/>` : "";
  const color = t.accent ? `<w:color w:val="${hex(t.accent)}"/>` : "";
  const size = (pt: number) => `<w:sz w:val="${hp(pt)}"/><w:szCs w:val="${hp(pt)}"/>`;
  const line = Math.round((t.bodyLead / t.bodySize) * 240);
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:styles xmlns:w="${W_NS}">` +
    `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>${size(t.bodySize)}</w:rPr></w:rPrDefault>` +
    `<w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="${line}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>` +
    style(
      "Title",
      "Title",
      `<w:b/>${color}${size(t.nameSize)}`,
      `<w:spacing w:after="${tw(t.nameAfter + 2)}"/>${jc}`,
    ) +
    style(
      "Headline",
      "Headline",
      size(t.headlineSize),
      `<w:spacing w:after="${tw(t.headlineAfter + 2)}"/>${jc}`,
    ) +
    style(
      "Contact",
      "Contact",
      size(t.contactSize),
      `<w:spacing w:after="${tw(t.contactAfter + 2)}"/>${jc}`,
    ) +
    style(
      "Heading1",
      "heading 1",
      `<w:b/>${color}${size(t.sectionSize)}`,
      `<w:keepNext/>${borderXml(t.sectionRule, t.accent)}<w:spacing w:before="${tw(t.sectionBefore)}" w:after="${tw(t.sectionAfter)}"/><w:outlineLvl w:val="0"/>`,
    ) +
    style(
      "Entry",
      "Entry",
      `<w:b/>${size(t.entrySize)}`,
      `<w:keepNext/><w:spacing w:before="${tw(t.entryBefore)}" w:after="0"/>`,
    ) +
    style("Bullet", "Bullet", ``, `<w:ind w:left="360" w:hanging="220"/>`) +
    `</w:styles>`
  );
}

/**
 * Bytes del DOCX del CV con la plantilla elegida (por defecto Clásica). Pasa `sniffCvFile` como `docx` y
 * `docxXmlToText` recupera el texto. Las URL y los emails son hipervínculos.
 */
export function buildCvDocx(doc: CvDocument, template: CvTemplateId = "clasica"): Uint8Array {
  const t = cvTemplate(template);
  const links = new Links();
  const documentPart = documentXml(doc, t, links);
  return zipStored([
    { name: "[Content_Types].xml", data: enc.encode(CONTENT_TYPES) },
    { name: "_rels/.rels", data: enc.encode(ROOT_RELS) },
    { name: "word/document.xml", data: enc.encode(documentPart) },
    { name: "word/_rels/document.xml.rels", data: enc.encode(documentRels(links)) },
    { name: "word/styles.xml", data: enc.encode(stylesXml(t)) },
  ]);
}

/** `CV-Nombre-Apellido.docx`, solo ASCII. Sin nombre: `CV.docx`. */
export function cvFileName(doc: Pick<CvDocument, "name">, ext: "docx" | "pdf" = "docx"): string {
  const words = foldCvText(doc.name)
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ""))
    .filter((w) => w !== "");
  if (words.length === 0) return `CV.${ext}`;
  const pick = words.length > 1 ? [words[0]!, words[words.length - 1]!] : [words[0]!];
  return `CV-${pick.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("-")}.${ext}`;
}
