import type { MarketMinimal, MarketMinimalSalaryGroup } from "./pool/market-minimal";

/**
 * Cálculos de los gráficos de `/market` (R35-04). Puro: recibe el mercado ya calculado (`buildMarketMinimal`) y,
 * si hay, un historial de cifras; devuelve números y niveles, nunca textos ni colores (la web los pone).
 *
 * - Porcentajes de dona y barra apilada que suman 100 exacto (método del mayor resto).
 * - Con menos de `CHART_MIN_CASES` avisos no hay gráfico: el nivel es `insuficiente`.
 * - Ranking de habilidades: las 8 primeras y el resto aparte, con `tiene` para «Ya la tenés».
 * - Rango de sueldos por moneda, solo con `CHART_MIN_CASES` casos o más.
 * - Variación a 14 días y puntos de la mini línea, solo si hay historial (si no, `null`).
 */

/** Con menos avisos (o casos de sueldo) que esto no se dibuja nada. */
export const CHART_MIN_CASES = 10;
/** Habilidades visibles en el ranking; el resto va aparte («Ver todas»). */
export const CHART_TOP_SKILLS = 8;
/** Ventana de la variación, en días. */
export const CHART_TREND_DAYS = 14;

const DAY_MS = 86_400_000;
const INT = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/**
 * Porcentajes enteros que suman 100 exacto. Cada uno parte del piso de su parte exacta y los puntos que faltan
 * van a quienes tienen el resto más grande (a igual resto, el primero). Sin casos devuelve ceros.
 */
export function percentagesSumTo100(counts: readonly number[]): number[] {
  const values = counts.map(safe);
  const total = values.reduce((a, b) => a + b, 0);
  if (total === 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * 100);
  const floors = exact.map(Math.floor);
  let missing = 100 - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((e, i) => ({ i, rest: e - Math.floor(e) }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (missing <= 0) break;
    floors[i] = (floors[i] ?? 0) + 1;
    missing -= 1;
  }
  return floors;
}

/** «1234» -> «1.234» */
export function formatInt(n: number): string {
  return INT.format(n);
}

/** «7.4» -> «7,4»; con `digits` decimales fijos. */
export function formatDecimal(n: number, digits = 1): string {
  return new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

/** «45» -> «45 %» (con espacio, como el resto de la pantalla). */
export function formatPercent(pct: number): string {
  return `${INT.format(pct)} %`;
}

export type ChartSlice<K extends string = string> = { key: K; count: number; pct: number };

function slices<K extends string>(keys: readonly K[], counts: Record<K, number>): ChartSlice<K>[] {
  const values = keys.map((k) => safe(counts[k]));
  const pcts = percentagesSumTo100(values);
  return keys.map((key, i) => ({ key, count: values[i] ?? 0, pct: pcts[i] ?? 0 }));
}

export type SkillInput = { slug: string; name: string; jobs: number; have: boolean };
export type RankedSkill = { slug: string; name: string; jobs: number; pct: number; tiene: boolean };

/** Las `top` primeras (ya ordenadas por quien llama) y el resto. El porcentaje es sobre los avisos vigentes. */
export function rankSkills(
  skills: readonly SkillInput[],
  vigentes: number,
  top: number = CHART_TOP_SKILLS,
): { top: RankedSkill[]; rest: RankedSkill[] } {
  const rows = skills.map((s) => ({
    slug: s.slug,
    name: s.name,
    jobs: s.jobs,
    pct: vigentes > 0 ? Math.min(100, Math.round((s.jobs / vigentes) * 100)) : 0,
    tiene: s.have,
  }));
  return { top: rows.slice(0, top), rest: rows.slice(top) };
}

export type SalaryRange = {
  currency: string;
  informed: number;
  /** Extremo bajo del rango publicado (cuartil bajo: la mitad de los avisos queda entre `low` y `high`). */
  low: number;
  median: number;
  high: number;
};

/** Rango por moneda, solo con `CHART_MIN_CASES` casos o más y con los números en orden. */
export function salaryRanges(groups: readonly MarketMinimalSalaryGroup[]): SalaryRange[] {
  return groups
    .filter(
      (g) =>
        g.informed >= CHART_MIN_CASES &&
        Number.isFinite(g.p25) &&
        Number.isFinite(g.median) &&
        Number.isFinite(g.p75) &&
        g.p25 <= g.median &&
        g.median <= g.p75,
    )
    .map((g) => ({
      currency: g.currency,
      informed: g.informed,
      low: g.p25,
      median: g.median,
      high: g.p75,
    }));
}

export type HistoryPoint = { /** AAAA-MM-DD */ date: string; value: number };
export type Trend = {
  current: number;
  /** Valor de hace 14 días (o el último punto anterior). */
  previous: number;
  delta: number;
  direction: "up" | "down" | "flat";
  /** Puntos de la mini línea en un cuadro de 0 a 100 (y hacia abajo: el valor más alto queda en 0). */
  points: { x: number; y: number }[];
};

function dayOf(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(t) ? null : t;
}

/**
 * Variación contra el último punto de hace 14 días o más. Sin historial, con un solo punto o sin un punto tan
 * viejo, devuelve `null`: no se estima nada.
 */
export function trendOf(history: readonly HistoryPoint[]): Trend | null {
  const byDay = new Map<number, number>();
  for (const h of history) {
    const t = dayOf(h.date);
    if (t === null || !Number.isFinite(h.value)) continue;
    byDay.set(t, h.value);
  }
  const series = [...byDay.entries()].sort((a, b) => a[0] - b[0]);
  const last = series.at(-1);
  if (!last || series.length < 2) return null;
  const limit = last[0] - CHART_TREND_DAYS * DAY_MS;
  let baseIndex = -1;
  series.forEach(([t], i) => {
    if (t <= limit) baseIndex = i;
  });
  if (baseIndex < 0) return null;
  const window = series.slice(baseIndex);
  const values = window.map(([, v]) => v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = window.length - 1;
  const points = window.map(([, v], i) => ({
    x: span > 0 ? Math.round((i / span) * 100) : 0,
    y: max === min ? 50 : Math.round(100 - ((v - min) / (max - min)) * 100),
  }));
  const current = last[1];
  const previous = window[0]?.[1] ?? current;
  const delta = current - previous;
  return {
    current,
    previous,
    delta,
    direction: delta > 0 ? "up" : delta < 0 ? "down" : "flat",
    points,
  };
}

export type MarketChartsHistory = Partial<
  Record<"vigentes" | "tomables" | "paraEmpezar", readonly HistoryPoint[]>
>;

export type MarketCharts =
  | { level: "insuficiente" }
  | {
      level: "ok";
      counts: { vigentes: number; tomables: number; paraEmpezar: number };
      trends: Record<"vigentes" | "tomables" | "paraEmpezar", Trend | null>;
      skills: { top: RankedSkill[]; rest: RankedSkill[]; tieneN: number };
      modality: ChartSlice<"remoto" | "hibrido" | "presencial" | "desconocida">[];
      origin: ChartSlice<"tomable" | "noDice" | "otros">[];
      salary: SalaryRange[];
    };

/** Todo lo que dibuja `/market`. Con menos de `CHART_MIN_CASES` avisos vigentes: `{ level: "insuficiente" }`. */
export function buildMarketCharts(
  market: MarketMinimal,
  history: MarketChartsHistory = {},
): MarketCharts {
  // No se fía del indicador: cuenta los avisos
  if (market.vigentes < CHART_MIN_CASES) return { level: "insuficiente" };
  const ranking = rankSkills(market.skills, market.vigentes);
  const trend = (key: keyof MarketChartsHistory) => {
    const h = history[key];
    return h ? trendOf(h) : null;
  };
  return {
    level: "ok",
    counts: {
      vigentes: market.vigentes,
      tomables: market.tomables,
      paraEmpezar: market.paraEmpezar,
    },
    trends: {
      vigentes: trend("vigentes"),
      tomables: trend("tomables"),
      paraEmpezar: trend("paraEmpezar"),
    },
    skills: { ...ranking, tieneN: ranking.top.filter((s) => s.tiene).length },
    modality: slices(["remoto", "hibrido", "presencial", "desconocida"] as const, market.modality),
    origin: slices(["tomable", "noDice", "otros"] as const, market.origin),
    salary: salaryRanges(market.salary.groups),
  };
}
