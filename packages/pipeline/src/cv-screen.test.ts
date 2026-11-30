import { describe, expect, it } from "vitest";
import type { CvMissing, CvSection, CvSectionId } from "./cv-out/model";
import {
  cvOverall,
  cvScreen,
  cvSectionStatuses,
  CV_EDITOR_SECTIONS,
  CV_PENDING_ORDER,
} from "./cv-screen";

const sec = (id: CvSectionId): CvSection => ({
  id,
  title: id,
  blocks: [{ heading: "Algo", detail: null, bullets: [] }],
});
const emptySec = (id: CvSectionId): CvSection => ({ id, title: id, blocks: [] });

const ALL: CvSectionId[] = ["summary", "experience", "education", "skills", "languages"];
const doc = (ids: CvSectionId[], missing: CvMissing[] = []) => ({
  sections: ids.map(sec),
  missing,
});

describe("cvScreen · los tres estados de «Tu CV»", () => {
  it("sin nada cargado: «empty», todo pendiente y solo los dos caminos", () => {
    const r = cvScreen(
      doc([], ["summary", "experience", "education", "skills", "languages", "links"]),
    );
    expect(r.state).toBe("empty");
    expect(r.pending).toEqual([...CV_PENDING_ORDER]);
    expect(r.showDoor).toBe(true);
  });

  it("secciones sin bloques cuentan como nada cargado", () => {
    const r = cvScreen({ sections: ALL.map(emptySec), missing: [] });
    expect(r.state).toBe("empty");
  });

  it("con datos parciales: «partial», sin la puerta y con lo que falta en orden", () => {
    const r = cvScreen(doc(["experience", "skills"]));
    expect(r.state).toBe("partial");
    expect(r.showDoor).toBe(false);
    expect(r.pending).toEqual(["summary", "education", "languages"]);
  });

  it("un solo dato ya es parcial (borde con «empty»)", () => {
    expect(cvScreen(doc(["skills"])).state).toBe("partial");
    expect(cvScreen(doc(["summary"])).state).toBe("partial");
  });

  // R35-03: el inglés se carga obligatoriamente en el alta; no cuenta como «algo cargado» para la puerta
  it("cuenta que solo hizo el alta (solo el inglés): «empty» y la puerta visible", () => {
    const r = cvScreen(doc(["languages"]));
    expect(r.state).toBe("empty");
    expect(r.showDoor).toBe(true);
    // el inglés sí está cargado: no figura como pendiente
    expect(r.pending).toEqual(["summary", "experience", "education", "skills"]);
  });

  it("el inglés más cualquier otra sección: ya no es la puerta", () => {
    for (const other of ["summary", "experience", "education", "skills", "projects"] as const) {
      const r = cvScreen(doc(["languages", other]));
      expect(r.state).toBe("partial");
      expect(r.showDoor).toBe(false);
    }
    const certs = cvScreen(doc(["languages", "certifications"]));
    expect(certs.showDoor).toBe(false);
  });

  it("el inglés con las otras cuatro: completo (el inglés sigue contando para completar)", () => {
    expect(cvScreen(doc(ALL)).state).toBe("complete");
  });

  it("falta un solo ítem: sigue parcial (borde con «complete»)", () => {
    const r = cvScreen(doc(["summary", "experience", "education", "skills"]));
    expect(r.state).toBe("partial");
    expect(r.pending).toEqual(["languages"]);
  });

  it("con las cinco secciones: «complete», sin pendientes", () => {
    const r = cvScreen(doc(ALL));
    expect(r.state).toBe("complete");
    expect(r.pending).toEqual([]);
    expect(r.showDoor).toBe(false);
  });

  it("los links no bloquean el estado completo", () => {
    expect(cvScreen(doc(ALL, ["links"])).state).toBe("complete");
  });

  it("proyectos valen como experiencia para quien recién empieza", () => {
    const r = cvScreen(doc(["summary", "projects", "education", "skills", "languages"]));
    expect(r.state).toBe("complete");
    expect(r.pending).not.toContain("experience");
  });

  it("certificaciones sueltas no reemplazan a educación", () => {
    const r = cvScreen(doc(["summary", "experience", "certifications", "skills", "languages"]));
    expect(r.pending).toEqual(["education"]);
  });

  it("sin documento (sin perfil): «empty»", () => {
    expect(cvScreen(null).state).toBe("empty");
  });
});

describe("cvScreen · borrador sin confirmar", () => {
  it("avisa del borrador en cualquier estado, sin cambiar el estado", () => {
    for (const ids of [[], ["experience"], ALL] as CvSectionId[][]) {
      const without = cvScreen(doc(ids));
      const withDraft = cvScreen(doc(ids), { hasDraft: true });
      expect(without.showDraftNotice).toBe(false);
      expect(withDraft.showDraftNotice).toBe(true);
      expect(withDraft.state).toBe(without.state);
      expect(withDraft.pending).toEqual(without.pending);
    }
  });

  it("con borrador y sin nada confirmado, la puerta sigue (el borrador no es un dato)", () => {
    expect(cvScreen(doc([]), { hasDraft: true }).showDoor).toBe(true);
  });

  it("es determinista y no muta la entrada", () => {
    const d = doc(["experience"]);
    const before = JSON.stringify(d);
    expect(cvScreen(d)).toEqual(cvScreen(d));
    expect(JSON.stringify(d)).toBe(before);
  });
});

const full = (id: CvSectionId, bullets = ["Hice algo"]): CvSection => ({
  id,
  title: id,
  blocks: [{ heading: "Algo", detail: null, bullets }],
});
const status = (
  d: { name?: string; contact?: string[]; sections: CvSection[]; missing?: CvMissing[] },
  id: (typeof CV_EDITOR_SECTIONS)[number],
) =>
  cvSectionStatuses({ name: "Persona A", contact: [], missing: [], ...d }).find((s) => s.id === id)!
    .status;

describe("cvSectionStatuses · estado de cada sección del editor", () => {
  it("devuelve las ocho secciones en orden", () => {
    expect(CV_EDITOR_SECTIONS).toEqual([
      "contact",
      "summary",
      "experience",
      "education",
      "skills",
      "languages",
      "extras",
      "links",
    ]);
    const r = cvSectionStatuses({ name: "", contact: [], sections: [], missing: [] });
    expect(r.map((s) => s.id)).toEqual([...CV_EDITOR_SECTIONS]);
    expect(r.every((s) => s.status === "empty" || s.status === "complete")).toBe(true);
  });

  it("datos y contacto: nombre y contacto completa; uno solo, falta algo; ninguno, vacía", () => {
    expect(status({ contact: ["a@example.com"], sections: [] }, "contact")).toBe("complete");
    expect(status({ contact: [], sections: [] }, "contact")).toBe("partial");
    expect(status({ name: "", contact: ["a@example.com"], sections: [] }, "contact")).toBe(
      "partial",
    );
    expect(status({ name: "", contact: [], sections: [] }, "contact")).toBe("empty");
  });

  it("resumen, estudios, habilidades e idiomas: completa si hay algo, vacía si no", () => {
    for (const [section, id] of [
      ["summary", "summary"],
      ["education", "education"],
      ["skills", "skills"],
      ["languages", "languages"],
    ] as const) {
      expect(status({ sections: [full(section)] }, id)).toBe("complete");
      expect(status({ sections: [emptySec(section)] }, id)).toBe("empty");
      expect(status({ sections: [] }, id)).toBe("empty");
    }
  });

  it("experiencia: completa con viñetas en todo; falta algo si un cargo no tiene; vacía sin cargos", () => {
    expect(status({ sections: [full("experience")] }, "experience")).toBe("complete");
    expect(status({ sections: [full("experience", [])] }, "experience")).toBe("partial");
    expect(
      status(
        {
          sections: [
            {
              id: "experience",
              title: "x",
              blocks: [
                { heading: "A", detail: null, bullets: ["uno"] },
                { heading: "B", detail: null, bullets: [] },
              ],
            },
          ],
        },
        "experience",
      ),
    ).toBe("partial");
    expect(status({ sections: [] }, "experience")).toBe("empty");
  });

  it("certificaciones y proyectos: completa con cualquiera de las dos, vacía sin ninguna", () => {
    expect(status({ sections: [full("certifications")] }, "extras")).toBe("complete");
    expect(status({ sections: [full("projects")] }, "extras")).toBe("complete");
    expect(status({ sections: [] }, "extras")).toBe("empty");
  });

  it("links: vacía si el CV los marca como faltantes", () => {
    expect(status({ sections: [], missing: ["links"] }, "links")).toBe("empty");
    expect(status({ sections: [], missing: [] }, "links")).toBe("complete");
  });

  it("es puro: no muta la entrada", () => {
    const d = { name: "A", contact: ["b"], sections: [full("summary")], missing: [] };
    const before = JSON.stringify(d);
    expect(cvSectionStatuses(d)).toEqual(cvSectionStatuses(d));
    expect(JSON.stringify(d)).toBe(before);
  });
});

describe("cvOverall · puntaje de la franja del diagnóstico", () => {
  it("promedia solo los ítems con puntaje, entero y con su nivel", () => {
    const r = cvOverall([
      { status: "scored", score: 6 },
      { status: "scored", score: 7 },
      { status: "waiting", score: null },
      { status: "soon", score: null },
    ]);
    expect(r).toEqual({ score: 7, level: "improvable", counted: 2 });
  });

  it("redondea como el resto del diagnóstico (6,5 → 7) y marca el nivel por el entero", () => {
    expect(
      cvOverall([
        { status: "scored", score: 8 },
        { status: "scored", score: 9 },
      ]),
    ).toEqual({
      score: 9,
      level: "good",
      counted: 2,
    });
    expect(cvOverall([{ status: "scored", score: 4 }])).toMatchObject({
      score: 4,
      level: "missing",
    });
  });

  it("sin ningún ítem con puntaje: null (no se inventa un número)", () => {
    expect(cvOverall([])).toBeNull();
    expect(cvOverall([{ status: "waiting", score: null }])).toBeNull();
  });
});
