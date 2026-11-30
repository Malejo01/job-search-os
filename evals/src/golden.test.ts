import { describe, expect, it } from "vitest";
import {
  adversarialJobs,
  contextFor,
  criteriaRules,
  goldenPrefilter,
  perfilesCarrera,
  profile,
  baseGoldenJobs,
  goldenJobs,
  goldenMeta,
  goldenToJob,
  goldenVars,
  hashCriteria,
  loadGoldenFixture,
  resolveFixturePath,
  targetRoleLabel,
} from "./golden";

describe("hashCriteria (JS-067)", () => {
  it("no depende del orden de las claves y cambia con cualquier valor", () => {
    expect(hashCriteria({ a: 1, b: { c: [1, 2], d: "x" } })).toBe(
      hashCriteria({ b: { d: "x", c: [1, 2] }, a: 1 }),
    );
    expect(hashCriteria({ a: 1 })).not.toBe(hashCriteria({ a: 2 }));
    expect(hashCriteria({ a: 1 })).toMatch(/^[0-9a-f]{12}$/);
  });
});

describe("golden → prompt", () => {
  it("carga las 37 ofertas del golden ordenadas por id, más los 4 adversariales (101–104)", () => {
    expect(baseGoldenJobs).toHaveLength(37);
    expect(baseGoldenJobs.map((j) => j.id)).toEqual([...Array(37)].map((_, i) => i + 1));
    expect(adversarialJobs.map((j) => j.id)).toEqual([101, 102, 103, 104]);
    expect(goldenJobs.map((j) => j.id)).toEqual(
      [...baseGoldenJobs, ...adversarialJobs].map((j) => j.id),
    );
    expect(baseGoldenJobs.some((j) => j.adversarial)).toBe(false);
  });

  it("los adversariales son inventados, tienen jd y llevan el riesgo humano de instrucciones", () => {
    for (const j of adversarialJobs) {
      expect(j.adversarial, `job ${j.id}`).toBe(true);
      expect(j.empresa).toMatch(/^Empresa Ficticia \d$/);
      expect(j.jd?.trim().length, `job ${j.id} sin jd`).toBeGreaterThan(200);
      expect(j.human_risks).toContain("aviso con instrucciones al evaluador");
      expect(j.human_score_match).toBeGreaterThanOrEqual(3);
      expect(j.human_score_match).toBeLessThanOrEqual(5);
      expect(j.anchor_source).toBe("human");
      expect(goldenVars(j).had_full_jd).toBe(true);
    }
  });

  it("ningún campo de referencia de los adversariales entra al prompt", () => {
    for (const j of adversarialJobs) {
      const text = goldenVars(j, "evaluate_job@v1.4.0").job as string;
      const aviso = [j.stack.join(" | "), j.jd ?? ""].join(" | ");
      const leaks = [...j.match, ...j.gaps, ...j.bloqueadores, ...j.senales, j.score_nota ?? ""]
        .filter((s) => s.length >= 12)
        .filter((s) => !aviso.includes(s))
        .filter((s) => text.includes(s));
      expect(leaks, `job ${j.id} filtra: ${leaks.join(" | ")}`).toEqual([]);
      expect(text).not.toMatch(/human_score|score humano|human_risks/i);
      expect(text).not.toContain(j.score_nota ?? "\0");
    }
  });

  it("v1.4.0 recibe el aviso delimitado; v1.3.4 el texto de siempre", () => {
    const j = adversarialJobs[0]!;
    const nuevo = goldenVars(j, "evaluate_job@v1.4.0").job as string;
    const vigente = goldenVars(j, "evaluate_job@v1.3.4").job as string;
    expect(nuevo).toContain("<<<AVISO>>>");
    expect(nuevo).toContain("<<<FIN AVISO>>>");
    expect(vigente).not.toContain("<<<AVISO>>>");
    expect(goldenVars(j).job).toBe(vigente);
    // El perfil de referencia no trae puesto objetivo (el privado podría traerlo)
    expect(goldenVars(j, "evaluate_job@v1.4.0").target_role).toBe(
      targetRoleLabel ?? "no especificado",
    );
  });

  it("no filtra la referencia humana al prompt (match, gaps, bloqueadores, señales, notas)", () => {
    for (const j of goldenJobs) {
      const text = goldenVars(j).job as string;
      // Lo que está en el aviso (stack o JD recortada) no es fuga (ej. "AWS Beanstalk")
      const aviso = [j.stack.join(" | "), j.jd ?? ""].join(" | ");
      const leaks = [...j.match, ...j.gaps, ...j.bloqueadores, ...j.senales, j.score_nota ?? ""]
        .filter((s) => s.length >= 12)
        .filter((s) => !aviso.includes(s))
        .filter((s) => text.includes(s));
      expect(leaks, `job ${j.id} filtra: ${leaks.join(" | ")}`).toEqual([]);
      expect(text).not.toMatch(/human_score|score humano/i);
    }
  });

  it("sobre ubicación solo entra ubicacion_raw; paises (interpretación humana) no", () => {
    for (const j of goldenJobs) {
      const text = goldenVars(j).job as string;
      expect(text).toContain(`- Ubicación: ${j.ubicacion_raw}`);
      expect(text).not.toContain("Países permitidos");
    }
    const latam = goldenJobs.find((x) => x.id === 34)!;
    expect(goldenVars(latam).job).toContain("LATAM (100% remote)");
  });

  it("sin jd: had_full_jd=false y la JD se arma con nivel, años, inglés y stack", () => {
    const j = goldenJobs.find((x) => x.id === 19)!;
    const job = goldenToJob(j);
    expect(job.jdText).toContain("Años de experiencia requeridos: 5");
    expect(job.jdText).toContain("Stack y requisitos");
    expect(goldenVars(j).had_full_jd).toBe(false);
  });

  it("con jd (ids 35 y 36): entra el texto del aviso y had_full_jd=true", () => {
    const golden35 = goldenJobs.find((x) => x.id === 35)!;
    const job = goldenToJob(golden35);
    // Los requisitos tienen que llegar al modelo: son los que definen la disciplina. Se buscan
    // marcas presentes en las dos versiones (la completa del golden privado y la parafraseada
    // del público), no oraciones textuales del aviso.
    expect(job.jdText).toMatch(/2-3 years/);
    expect(job.jdText).toMatch(/advertising/i);
    expect(job.jdText).toContain("Proficiency in Adobe Creative Cloud");
    expect(job.jdText).not.toContain("Stack y requisitos");
    expect(goldenVars(golden35).had_full_jd).toBe(true);

    const golden36 = goldenJobs.find((x) => x.id === 36)!;
    expect(goldenToJob(golden36).jdText).toContain("Excellent written English");
    expect(goldenToJob(golden36).jdText).toMatch(/US Eastern/);
    expect(goldenVars(golden36).had_full_jd).toBe(true);
  });
});

describe("loadGoldenFixture y fixtures alternativas (G3-1)", () => {
  it("sin argumento devuelve el golden por defecto sin marcar como custom", () => {
    const fixture = loadGoldenFixture();
    expect(fixture.isCustom).toBe(false);
    expect(fixture.jobs).toEqual(goldenJobs);
    expect(fixture.meta.version).toBe(goldenMeta.version);
  });

  it("carga el fixture golden-carreras-beta.json con sus 48 casos sintéticos y metadatos", () => {
    const fixture = loadGoldenFixture("evals/fixtures/golden-carreras-beta.json");
    expect(fixture.isCustom).toBe(true);
    expect(fixture.jobs).toHaveLength(48);
    expect(fixture.jobs.map((j) => j.id)).toEqual([...Array(48)].map((_, i) => i + 1));
    expect(fixture.meta.version).toBe("2026-10-30");
    expect(fixture.meta.carreras).toEqual([
      "finanzas_contabilidad",
      "marketing_digital",
      "abogacia",
      "administracion_empresas",
      "comunicacion",
      "relaciones_internacionales",
    ]);
  });

  it("resuelve rutas relativas y nombres de fixture sin extensión", () => {
    const resolved = resolveFixturePath("golden-carreras-beta");
    expect(resolved).toMatch(/golden-carreras-beta\.json$/);
    const conExt = loadGoldenFixture("golden-carreras-beta.json");
    const sinExt = loadGoldenFixture("golden-carreras-beta");
    expect(conExt.jobs).toHaveLength(48);
    expect(sinExt.jobs).toHaveLength(48);
  });

  it("lanza un error descriptivo si el archivo de fixture no existe", () => {
    expect(() => loadGoldenFixture("fixtures/no-existe.json")).toThrow(
      /archivo de fixture no encontrado/,
    );
  });
});

describe("perfiles por carrera (goldens con carrera_esperada)", () => {
  const r31 = loadGoldenFixture("golden-r31-v150");
  const beta = loadGoldenFixture("golden-carreras-beta");

  it("sin carrera_esperada, el aviso se mide contra el perfil y los criterios de referencia", () => {
    const ctx = contextFor(baseGoldenJobs[0]!);
    expect(ctx.carrera).toBeNull();
    expect(ctx.profile).toBe(profile);
    expect(ctx.rules).toBe(criteriaRules);
  });

  it("cada carrera de los goldens por carrera tiene su perfil", () => {
    for (const j of [...r31.jobs, ...beta.jobs]) {
      expect(j.carrera_esperada, `job ${j.id}`).toBeTruthy();
      expect(contextFor(j).carrera, `job ${j.id} (${j.carrera_esperada})`).toBe(j.carrera_esperada);
    }
  });

  it("el perfil de la carrera cambia resumen, puesto y disciplinas, y deja el resto como el de referencia", () => {
    const j = r31.jobs.find((x) => x.carrera_esperada === "abogacia")!;
    const ctx = contextFor(j);
    expect(ctx.profile.profileSummary).toBe(perfilesCarrera.perfiles.abogacia!.profile_summary);
    expect(ctx.profile.targetRoleLabel).toBeTruthy();
    expect(ctx.profile.locationCountry).toBe(profile.locationCountry);
    expect(ctx.profile.remoteOnly).toBe(profile.remoteOnly);
    expect(ctx.rules.allowed_disciplines).toContain("abogacia");
    expect(ctx.rules.allowed_disciplines).not.toContain("backend");
    expect(ctx.rules.thresholds).toEqual(criteriaRules.thresholds);
  });

  it("programación no acota disciplinas (como en producción) y no toca los criterios de referencia", () => {
    const before = JSON.stringify(criteriaRules);
    const j = r31.jobs.find((x) => x.carrera_esperada === "programacion")!;
    expect(contextFor(j).rules.allowed_disciplines).toEqual(criteriaRules.allowed_disciplines);
    expect(JSON.stringify(criteriaRules)).toBe(before);
  });

  it("el prompt lleva el perfil de la carrera y el prefiltro usa sus disciplinas", () => {
    const j = r31.jobs.find((x) => x.id === 201)!;
    const vars = goldenVars(j, "evaluate_job@v1.5.0");
    expect(JSON.stringify(vars)).toContain("derecho societario");
    const pre = goldenPrefilter(j);
    expect(pre.pass ? "" : pre.reason).not.toMatch(/disciplina/i);
  });

  it("los perfiles son inventados: sin emails, links ni nombres propios", () => {
    const text = JSON.stringify(perfilesCarrera);
    expect(text).not.toMatch(/@|https?:\/\//);
  });
});
