import { describe, expect, it } from "vitest";
import {
  DEFAULT_JOB_TAB,
  JOB_COMMON_BLOCKS,
  JOB_TABS,
  JOB_TAB_BLOCKS,
  jobTabBlocks,
  jobTabCounts,
  nextJobTab,
  parseJobTab,
} from "./job-detail-tabs";

describe("parseJobTab (R35-01): la pestaña vive en la URL y falla cerrado", () => {
  it("las cuatro pestañas conocidas pasan tal cual", () => {
    for (const tab of JOB_TABS) expect(parseJobTab(tab)).toBe(tab);
  });
  it("sin valor, vacío o desconocido cae en Resumen", () => {
    expect(parseJobTab(undefined)).toBe("resumen");
    expect(parseJobTab("")).toBe("resumen");
    expect(parseJobTab("otra")).toBe("resumen");
    expect(parseJobTab("Requisitos")).toBe("resumen");
    expect(parseJobTab(" requisitos")).toBe("resumen");
    expect(parseJobTab("requisitos&tab=postularme")).toBe("resumen");
    expect(parseJobTab("__proto__")).toBe("resumen");
    expect(parseJobTab("constructor")).toBe("resumen");
  });
  it("Resumen es la pestaña por defecto y la primera", () => {
    expect(DEFAULT_JOB_TAB).toBe("resumen");
    expect(JOB_TABS[0]).toBe("resumen");
    expect(JOB_TABS).toEqual(["resumen", "requisitos", "habilidades", "postularme"]);
  });
});

describe("jobTabCounts: el número que suma cada pestaña", () => {
  it("evaluada con requisitos sin confirmar y habilidades sin cargar", () => {
    const c = jobTabCounts({ evaluated: true, requisitosSinConfirmar: 2, habilidadesSinCargar: 3 });
    expect(c.requisitos).toEqual({ kind: "sin_confirmar", n: 2 });
    expect(c.habilidades).toEqual({ kind: "sin_cargar", n: 3 });
    expect(c.resumen).toBeNull();
    expect(c.postularme).toBeNull();
  });
  it("con cero no hay número (null)", () => {
    const c = jobTabCounts({ evaluated: true, requisitosSinConfirmar: 0, habilidadesSinCargar: 0 });
    expect(c.requisitos).toBeNull();
    expect(c.habilidades).toBeNull();
  });
  it("antes de evaluar, Requisitos es «sin_evaluar» aunque haya números", () => {
    const c = jobTabCounts({
      evaluated: false,
      requisitosSinConfirmar: 5,
      habilidadesSinCargar: 0,
    });
    expect(c.requisitos).toEqual({ kind: "sin_evaluar" });
    expect(c.habilidades).toBeNull();
  });
  it("antes de evaluar, Habilidades cuenta las que el aviso menciona y no están cargadas", () => {
    const c = jobTabCounts({
      evaluated: false,
      requisitosSinConfirmar: 0,
      habilidadesSinCargar: 2,
    });
    expect(c.habilidades).toEqual({ kind: "sin_cargar", n: 2 });
  });
  it("números inválidos (negativos, NaN, infinitos) valen cero; los decimales se truncan", () => {
    const c = jobTabCounts({
      evaluated: true,
      requisitosSinConfirmar: Number.NaN,
      habilidadesSinCargar: -4,
    });
    expect(c.requisitos).toBeNull();
    expect(c.habilidades).toBeNull();
    const d = jobTabCounts({
      evaluated: true,
      requisitosSinConfirmar: Number.POSITIVE_INFINITY,
      habilidadesSinCargar: 2.9,
    });
    expect(d.requisitos).toBeNull();
    expect(d.habilidades).toEqual({ kind: "sin_cargar", n: 2 });
  });
  it("devuelve siempre las cuatro claves", () => {
    const c = jobTabCounts({ evaluated: true, requisitosSinConfirmar: 1, habilidadesSinCargar: 1 });
    expect(Object.keys(c).sort()).toEqual([...JOB_TABS].sort());
  });
});

describe("jobTabBlocks: nada se pierde al reorganizar", () => {
  it("evaluada: cada bloque de la página vieja está en exactamente una pestaña", () => {
    const todos = JOB_TABS.flatMap((t) => jobTabBlocks(t, { evaluated: true }));
    expect(new Set(todos).size).toBe(todos.length);
    for (const b of [
      "datos_aviso",
      "pocas_palabras",
      "condiciones",
      "como_encaja",
      "repetido",
      "cruce_encaje",
      "ayuda_puntaje",
      "que_vas_a_hacer",
      "transparencia",
      "posible_duplicado",
      "fuentes",
      "descripcion",
      "tabla_requisitos",
      "que_buscan",
      "afinidad",
      "como_se_calculo",
      "valoracion",
      "habilidades",
      "preparar",
    ] as const) {
      expect(todos).toContain(b);
    }
  });
  it("sin evaluar: «antes_de_evaluar» está en Resumen y en Requisitos, y no hay tabla ni valoración", () => {
    expect(jobTabBlocks("resumen", { evaluated: false })).toContain("antes_de_evaluar");
    expect(jobTabBlocks("requisitos", { evaluated: false })).toEqual(["antes_de_evaluar"]);
    const todos = JOB_TABS.flatMap((t) => jobTabBlocks(t, { evaluated: false }));
    expect(todos).not.toContain("como_encaja");
    expect(todos).not.toContain("tabla_requisitos");
    expect(todos).not.toContain("valoracion");
  });
  it("evaluada: «antes_de_evaluar» no aparece", () => {
    const todos = JOB_TABS.flatMap((t) => jobTabBlocks(t, { evaluated: true }));
    expect(todos).not.toContain("antes_de_evaluar");
  });
  it("Postularme lleva «preparar»; Habilidades, «habilidades»", () => {
    expect(jobTabBlocks("postularme", { evaluated: true })).toEqual(["preparar"]);
    expect(jobTabBlocks("habilidades", { evaluated: false })).toEqual(["habilidades"]);
  });
  it("lo común (estado, atribución, corrección) no se repite dentro de una pestaña", () => {
    const todos = JOB_TABS.flatMap((t) => JOB_TAB_BLOCKS[t].map((b) => b.block));
    for (const c of JOB_COMMON_BLOCKS) expect(todos as string[]).not.toContain(c);
    expect([...JOB_COMMON_BLOCKS]).toEqual(["estado", "atribucion", "correccion"]);
  });
});

describe("nextJobTab: flechas, Inicio y Fin", () => {
  it("derecha e izquierda dan la vuelta", () => {
    expect(nextJobTab("resumen", "ArrowRight")).toBe("requisitos");
    expect(nextJobTab("postularme", "ArrowRight")).toBe("resumen");
    expect(nextJobTab("resumen", "ArrowLeft")).toBe("postularme");
    expect(nextJobTab("habilidades", "ArrowLeft")).toBe("requisitos");
  });
  it("Inicio y Fin van a los extremos", () => {
    expect(nextJobTab("habilidades", "Home")).toBe("resumen");
    expect(nextJobTab("habilidades", "End")).toBe("postularme");
  });
  it("cualquier otra tecla no mueve nada (null)", () => {
    expect(nextJobTab("resumen", "Enter")).toBeNull();
    expect(nextJobTab("resumen", "ArrowDown")).toBeNull();
    expect(nextJobTab("resumen", "a")).toBeNull();
  });
});
