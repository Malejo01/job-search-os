import { describe, expect, it } from "vitest";
import {
  buildMarketCharts,
  CHART_MIN_CASES,
  CHART_TOP_SKILLS,
  formatDecimal,
  formatInt,
  formatPercent,
  percentagesSumTo100,
  rankSkills,
  salaryRanges,
  trendOf,
} from "./market-charts";
import type { MarketMinimal } from "./pool/market-minimal";

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

function market(over: Partial<MarketMinimal> = {}): MarketMinimal {
  return {
    asOf: "2026-11-30T12:00:00.000Z",
    vigentes: 40,
    tomables: 20,
    paraEmpezar: 5,
    enoughForChart: true,
    skills: [],
    skillsHave: 0,
    modality: { remoto: 20, hibrido: 10, presencial: 5, desconocida: 5 },
    origin: { tomable: 20, noDice: 10, otros: 10 },
    salary: { withSalary: 0, groups: [], hiddenCurrencies: 0 },
    ...over,
  };
}

describe("percentagesSumTo100 (mayor resto)", () => {
  it("tres tercios suman 100 exacto", () => {
    const p = percentagesSumTo100([1, 1, 1]);
    expect(sum(p)).toBe(100);
    expect([...p].sort()).toEqual([33, 33, 34]);
  });

  it("reparte el resto a quien tiene la fracción más grande y respeta el orden", () => {
    // 50,5 / 30,3 / 19,2 -> 50, 30, 19 más un punto para el resto mayor (0,5)
    expect(percentagesSumTo100([505, 303, 192])).toEqual([51, 30, 19]);
  });

  it("los empates de resto los gana el primero", () => {
    expect(percentagesSumTo100([1, 1])).toEqual([50, 50]);
    expect(percentagesSumTo100([1, 1, 1, 1, 1, 1, 1])).toHaveLength(7);
    expect(sum(percentagesSumTo100([1, 1, 1, 1, 1, 1, 1]))).toBe(100);
  });

  it("sin casos devuelve ceros, no inventa", () => {
    expect(percentagesSumTo100([0, 0, 0])).toEqual([0, 0, 0]);
    expect(percentagesSumTo100([])).toEqual([]);
  });

  it("un valor negativo o no finito cuenta como cero", () => {
    expect(percentagesSumTo100([-3, Number.NaN, 4])).toEqual([0, 0, 100]);
  });

  it("siempre suma 100 con muchos casos distintos", () => {
    for (const counts of [
      [7, 13, 29, 51],
      [1, 2, 3, 4, 5],
      [999, 1],
      [3, 3, 3, 1],
    ]) {
      expect(sum(percentagesSumTo100(counts))).toBe(100);
    }
  });
});

describe("formato", () => {
  it("enteros con punto de miles", () => {
    expect(formatInt(1234)).toBe("1.234");
    expect(formatInt(7)).toBe("7");
    expect(formatInt(1234.6)).toBe("1.235");
  });
  it("decimales con coma", () => {
    expect(formatDecimal(7.4)).toBe("7,4");
    expect(formatDecimal(7, 1)).toBe("7,0");
    expect(formatDecimal(1234.56, 2)).toBe("1.234,56");
  });
  it("porcentaje con espacio, como el resto de la pantalla", () => {
    expect(formatPercent(45)).toBe("45 %");
    expect(formatPercent(0)).toBe("0 %");
  });
});

describe("rankSkills", () => {
  const rows = Array.from({ length: 11 }, (_, i) => ({
    slug: `s${i}`,
    name: `Habilidad ${i}`,
    jobs: 30 - i,
    have: i % 2 === 0,
  }));

  it("las 8 primeras y el resto aparte, con «tiene»", () => {
    const r = rankSkills(rows, 40);
    expect(CHART_TOP_SKILLS).toBe(8);
    expect(r.top).toHaveLength(8);
    expect(r.rest).toHaveLength(3);
    expect(r.top[0]).toMatchObject({ slug: "s0", jobs: 30, pct: 75, tiene: true });
    expect(r.top[1]?.tiene).toBe(false);
  });

  it("el porcentaje nunca pasa de 100 ni se calcula con cero avisos", () => {
    expect(rankSkills([{ slug: "a", name: "A", jobs: 50, have: false }], 40).top[0]?.pct).toBe(100);
    expect(rankSkills([{ slug: "a", name: "A", jobs: 5, have: false }], 0).top[0]?.pct).toBe(0);
  });

  it("con menos de 8 no hay resto", () => {
    const r = rankSkills(rows.slice(0, 3), 40);
    expect(r.top).toHaveLength(3);
    expect(r.rest).toEqual([]);
  });
});

describe("salaryRanges", () => {
  const group = (currency: string, informed: number) => ({
    currency,
    informed,
    period: "mensual" as const,
    p25: 100,
    median: 150,
    p75: 200,
  });

  it("solo con 10 casos o más por moneda", () => {
    expect(CHART_MIN_CASES).toBe(10);
    const out = salaryRanges([group("USD", 10), group("ARS", 9)]);
    expect(out.map((g) => g.currency)).toEqual(["USD"]);
    expect(out[0]).toMatchObject({ low: 100, median: 150, high: 200, informed: 10 });
  });

  it("sin grupos devuelve vacío", () => {
    expect(salaryRanges([])).toEqual([]);
  });

  it("descarta un grupo con números desordenados en vez de dibujarlo mal", () => {
    expect(salaryRanges([{ ...group("USD", 12), p25: 300, p75: 200 }])).toEqual([]);
  });
});

describe("trendOf (14 días)", () => {
  const series = (values: number[], start = "2026-11-10") =>
    values.map((value, i) => {
      const d = new Date(Date.parse(`${start}T00:00:00Z`) + i * 86_400_000);
      return { date: d.toISOString().slice(0, 10), value };
    });

  it("sin datos o con un solo punto no hay tendencia", () => {
    expect(trendOf([])).toBeNull();
    expect(trendOf(series([5]))).toBeNull();
  });

  it("sin un punto de hace 14 días o más no hay variación", () => {
    expect(trendOf(series([1, 2, 3, 4, 5]))).toBeNull();
  });

  it("variación contra el último punto de hace 14 días o más", () => {
    // 15 puntos: del 10/11 al 24/11. Último 24/11 = 30; hace 14 días = 10/11 = 20
    const values = Array.from({ length: 15 }, (_, i) => 20 + Math.round((i * 10) / 14));
    const t = trendOf(series(values));
    expect(t).not.toBeNull();
    expect(t?.current).toBe(30);
    expect(t?.previous).toBe(20);
    expect(t?.delta).toBe(10);
    expect(t?.direction).toBe("up");
    expect(t?.points).toHaveLength(15);
    for (const p of t?.points ?? []) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(100);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(100);
    }
    // Sube: el último punto queda arriba (y chico)
    expect(t?.points.at(-1)?.y).toBe(0);
    expect(t?.points[0]?.y).toBe(100);
  });

  it("baja y queda igual", () => {
    const down = trendOf(series(Array.from({ length: 15 }, (_, i) => 30 - i)));
    expect(down?.direction).toBe("down");
    expect(down?.delta).toBe(-14);
    const flat = trendOf(series(Array.from({ length: 15 }, () => 7)));
    expect(flat?.direction).toBe("flat");
    expect(flat?.delta).toBe(0);
    expect(flat?.points.every((p) => p.y === 50)).toBe(true);
  });

  it("ordena la serie y descarta fechas o valores inválidos", () => {
    const s = [...series(Array.from({ length: 15 }, (_, i) => i))].reverse();
    s.push({ date: "no-es-fecha", value: 99 }, { date: "2026-11-12", value: Number.NaN });
    const t = trendOf(s);
    expect(t?.current).toBe(14);
    expect(t?.previous).toBe(0);
  });
});

describe("buildMarketCharts", () => {
  it("con menos de 10 avisos devuelve «insuficiente» y nada más", () => {
    const out = buildMarketCharts(market({ vigentes: 9, enoughForChart: false }));
    expect(out).toEqual({ level: "insuficiente" });
  });

  it("con 10 o más devuelve todos los bloques; las tajadas suman 100", () => {
    const out = buildMarketCharts(
      market({
        vigentes: 10,
        modality: { remoto: 3, hibrido: 3, presencial: 3, desconocida: 1 },
        origin: { tomable: 4, noDice: 3, otros: 3 },
        skills: [{ slug: "a", name: "A", jobs: 6, share: 0.6, have: true }],
      }),
    );
    if (out.level !== "ok") throw new Error("debía haber gráficos");
    expect(out.modality.map((s) => s.key)).toEqual([
      "remoto",
      "hibrido",
      "presencial",
      "desconocida",
    ]);
    expect(sum(out.modality.map((s) => s.pct))).toBe(100);
    expect(out.origin.map((s) => s.key)).toEqual(["tomable", "noDice", "otros"]);
    expect(sum(out.origin.map((s) => s.pct))).toBe(100);
    expect(out.skills.top[0]).toMatchObject({ slug: "a", pct: 60, tiene: true });
    expect(out.counts.vigentes).toBe(10);
    expect(out.trends.vigentes).toBeNull();
  });

  it("no se fía de enoughForChart: cuenta los avisos", () => {
    expect(buildMarketCharts(market({ vigentes: 9, enoughForChart: true })).level).toBe(
      "insuficiente",
    );
  });

  it("la tendencia aparece solo si se pasa un historial con datos", () => {
    const history = Array.from({ length: 15 }, (_, i) => ({
      date: new Date(Date.parse("2026-11-10T00:00:00Z") + i * 86_400_000)
        .toISOString()
        .slice(0, 10),
      value: 20 + i,
    }));
    const out = buildMarketCharts(market(), { vigentes: history });
    if (out.level !== "ok") throw new Error("debía haber gráficos");
    expect(out.trends.vigentes?.direction).toBe("up");
    expect(out.trends.tomables).toBeNull();
  });
});
