import {
  formatInt,
  formatPercent,
  formatSalaryAmount,
  type ChartSlice,
  type MarketCharts,
  type RankedSkill,
  type SalaryRange,
  type Trend,
} from "@job-search-os/pipeline";
import type { ReactNode } from "react";
import { GRAFICOS_TEXTOS as G } from "@/lib/textos-mercado-graficos";
import { MERCADO_TEXTOS as T } from "@/lib/textos-rediseno";
import { ChartReveal } from "./chart-reveal";

/**
 * Gráficos de `/market` (R35-04). Server Components: SVG armado en el servidor, sin librerías. Cada gráfico es una
 * `<figure>` con su descripción, el SVG con `role="img"` + `<title>`/`<desc>`, la leyenda o el texto con cada número
 * (nunca el color solo) y «Ver como tabla» con los mismos datos. Los colores salen de los tokens de la marca (que
 * cambian en oscuro) y de dos tonos propios con su par para oscuro; todos pasan 3:1 contra la tarjeta.
 */
type Swatch = { fill: string; stroke: string; bg: string };

const SWATCHES: readonly Swatch[] = [
  { fill: "fill-link", stroke: "stroke-link", bg: "bg-link" },
  {
    fill: "fill-[#0f766e] dark:fill-[#5eead4]",
    stroke: "stroke-[#0f766e] dark:stroke-[#5eead4]",
    bg: "bg-[#0f766e] dark:bg-[#5eead4]",
  },
  {
    fill: "fill-[#b45309] dark:fill-[#fbbf24]",
    stroke: "stroke-[#b45309] dark:stroke-[#fbbf24]",
    bg: "bg-[#b45309] dark:bg-[#fbbf24]",
  },
  { fill: "fill-fg-subtle", stroke: "stroke-fg-subtle", bg: "bg-fg-subtle" },
];

const MODALITY_SWATCH = { remoto: 0, hibrido: 1, presencial: 2, desconocida: 3 } as const;
const ORIGIN_SWATCH = { tomable: 0, otros: 2, noDice: 3 } as const;
const swatch = (i: number): Swatch => SWATCHES[i] ?? SWATCHES[3]!;

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
const ofertas = (n: number) => (n === 1 ? "oferta" : "ofertas");

type Ok = Extract<MarketCharts, { level: "ok" }>;

/** Cada tajada con el punto (0 a 100) donde empieza: la suma de las anteriores. */
function withStarts<S extends ChartSlice>(slices: readonly S[]): (S & { start: number })[] {
  return slices.map((s, i) => ({
    ...s,
    start: slices.slice(0, i).reduce((acc, p) => acc + p.pct, 0),
  }));
}

function DataTable({
  head,
  rows,
  label,
}: {
  label: string;
  head: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    // Si la tabla scrollea (390 px), la región se alcanza con el teclado (axe: scrollable-region-focusable)
    <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto">
      <table className="w-full min-w-0 border-collapse text-left text-sm text-fg">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="border-b border-line px-2 py-1 font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join("|")}>
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="border-b border-line px-2 py-1 font-normal">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="border-b border-line px-2 py-1">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Marco común: descripción corta, el gráfico y la tabla con los mismos datos. */
function ChartFigure({
  id,
  description,
  head,
  rows,
  children,
}: {
  id: string;
  description: string;
  head: readonly string[];
  rows: readonly (readonly string[])[];
  children: ReactNode;
}) {
  return (
    <figure data-testid={`grafico-${id}`} className="m-0 flex min-w-0 flex-col gap-3">
      <figcaption className="text-sm text-fg-muted">{description}</figcaption>
      <ChartReveal className="flex min-w-0 flex-col gap-3">{children}</ChartReveal>
      <details className="text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-link underline underline-offset-2 hover:text-link-hover">
          {G.verTabla}
        </summary>
        <DataTable head={head} rows={rows} label={`${G.tabla.region}: ${description}`} />
      </details>
    </figure>
  );
}

function SvgHead({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <>
      <title id={`${id}-t`}>{title}</title>
      <desc id={`${id}-d`}>{description}</desc>
    </>
  );
}

function Legend({ items }: { items: readonly { label: string; swatch: Swatch }[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm text-fg">
      {items.map((it) => (
        <li key={it.label} className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={`inline-block h-3 w-3 shrink-0 rounded-sm ${it.swatch.bg}`}
          />
          <span className="break-words">{it.label}</span>
        </li>
      ))}
    </ul>
  );
}

/* ─────────── Cifras con tendencia ─────────── */

function Sparkline({ trend, id }: { trend: Trend; id: string }) {
  const points = trend.points.map((p) => `${p.x},${p.y}`).join(" ");
  return (
    <svg
      viewBox="-2 -4 104 108"
      preserveAspectRatio="none"
      role="img"
      aria-labelledby={`${id}-t ${id}-d`}
      className="h-8 w-24 shrink-0 overflow-visible"
    >
      <SvgHead id={id} title={G.cifras.tendenciaTitulo} description={G.cifras.tendenciaDesc} />
      <polyline
        points={points}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-link"
      />
    </svg>
  );
}

function variationText(trend: Trend): string {
  if (trend.direction === "flat") return G.cifras.igual;
  const n = formatInt(Math.abs(trend.delta));
  return fill(trend.direction === "up" ? G.cifras.sube : G.cifras.baja, { n });
}

export function BigNumbers({ charts }: { charts: Ok }) {
  const rows = [
    {
      key: "vigentes",
      n: charts.counts.vigentes,
      label: G.cifras.hoy,
      trend: charts.trends.vigentes,
    },
    {
      key: "tomables",
      n: charts.counts.tomables,
      label: G.cifras.tomables,
      trend: charts.trends.tomables,
    },
    {
      key: "paraEmpezar",
      n: charts.counts.paraEmpezar,
      label: G.cifras.paraEmpezar,
      trend: charts.trends.paraEmpezar,
    },
  ] as const;
  return (
    <ChartFigure
      id="cifras"
      description={G.cifras.descripcion}
      head={[G.tabla.cifra, G.tabla.cantidad, G.tabla.variacion]}
      rows={rows.map((r) => [r.label, formatInt(r.n), r.trend ? variationText(r.trend) : "-"])}
    >
      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-3">
        {rows.map((r) => (
          <li key={r.key} className="flex min-w-0 flex-col gap-1">
            <span className="text-3xl font-bold text-fg">{formatInt(r.n)}</span>
            <span className="break-words text-sm text-fg">{r.label}</span>
            {r.trend ? (
              <span className="flex items-center gap-2 text-sm text-fg-muted">
                <Sparkline trend={r.trend} id={`spark-${r.key}`} />
                <span aria-hidden="true">
                  {r.trend.direction === "up" ? "▲" : r.trend.direction === "down" ? "▼" : "■"}
                </span>
                <span className="break-words">{variationText(r.trend)}</span>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </ChartFigure>
  );
}

/* ─────────── Ranking de habilidades ─────────── */

function Bar({ pct, have }: { pct: number; have: boolean }) {
  return (
    <svg
      viewBox="0 0 100 4"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-2 w-full overflow-hidden rounded-badge"
    >
      <rect width="100" height="4" className="fill-surface-muted" />
      {pct > 0 ? (
        <rect
          width={Math.max(pct, 1.5)}
          height="4"
          className={have ? swatch(0).fill : swatch(3).fill}
        />
      ) : null}
    </svg>
  );
}

function SkillRow({ skill, vigentes }: { skill: RankedSkill; vigentes: number }) {
  return (
    <li className="flex min-w-0 flex-col gap-1">
      <span className="break-words text-sm text-fg">
        {fill(T.habilidades.fila, {
          nombre: skill.name,
          n: formatInt(skill.jobs),
          total: formatInt(vigentes),
          pct: skill.pct,
        })}
        {" · "}
        <strong
          className={
            skill.tiene
              ? "rounded-badge border border-line-strong px-2 text-xs font-bold text-fg"
              : "text-xs font-bold text-fg-muted"
          }
        >
          {skill.tiene ? T.habilidades.laTenes : T.habilidades.noLaTenes}
        </strong>
      </span>
      <Bar pct={skill.pct} have={skill.tiene} />
    </li>
  );
}

export function SkillsRanking({ charts }: { charts: Ok }) {
  const { top, rest } = charts.skills;
  const vigentes = charts.counts.vigentes;
  const all = [...top, ...rest];
  return (
    <ChartFigure
      id="habilidades"
      description={G.ranking.descripcion}
      head={[G.tabla.habilidad, G.tabla.ofertas, G.tabla.porcentaje, G.tabla.tenesCargada]}
      rows={all.map((s) => [
        s.name,
        formatInt(s.jobs),
        formatPercent(s.pct),
        s.tiene ? G.tabla.si : G.tabla.no,
      ])}
    >
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {top.map((s) => (
          <SkillRow key={s.slug} skill={s} vigentes={vigentes} />
        ))}
      </ul>
      {rest.length > 0 ? (
        <details data-testid="habilidades-resto" className="text-sm">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-link underline underline-offset-2 hover:text-link-hover">
            {fill(G.ranking.verTodas, { n: rest.length })}
          </summary>
          <ul className="m-0 mt-2 flex list-none flex-col gap-3 p-0">
            {rest.map((s) => (
              <SkillRow key={s.slug} skill={s} vigentes={vigentes} />
            ))}
          </ul>
        </details>
      ) : null}
    </ChartFigure>
  );
}

/* ─────────── Dona ─────────── */

export function Donut({
  slices,
  labels,
}: {
  slices: Ok["modality"];
  labels: Record<ChartSlice["key"], string>;
}) {
  // El círculo mide 100 de perímetro (`pathLength`): el porcentaje es el largo del trazo
  const arcs = withStarts(slices);
  const items = slices.map((s) => ({
    label: fill(G.modalidad.leyendaFila, {
      etiqueta: labels[s.key] ?? s.key,
      pct: s.pct,
      n: `${formatInt(s.count)} ${ofertas(s.count)}`,
    }),
    swatch: swatch(MODALITY_SWATCH[s.key as keyof typeof MODALITY_SWATCH]),
  }));
  return (
    <ChartFigure
      id="modalidad"
      description={G.modalidad.descripcion}
      head={[G.tabla.categoria, G.tabla.ofertas, G.tabla.porcentaje]}
      rows={slices.map((s) => [labels[s.key] ?? s.key, formatInt(s.count), formatPercent(s.pct)])}
    >
      <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center">
        <svg
          viewBox="0 0 42 42"
          role="img"
          aria-labelledby="dona-t dona-d"
          className="h-40 w-40 shrink-0"
        >
          <SvgHead id="dona" title={G.modalidad.titulo} description={G.modalidad.descripcion} />
          <circle
            cx="21"
            cy="21"
            r="15.9155"
            fill="none"
            strokeWidth="6"
            className="stroke-surface-muted"
          />
          {arcs
            .filter((a) => a.pct > 0)
            .map((a) => (
              <circle
                key={a.key}
                cx="21"
                cy="21"
                r="15.9155"
                fill="none"
                strokeWidth="6"
                pathLength={100}
                strokeDasharray={`${Math.max(a.pct - 0.6, 0.4)} ${100 - Math.max(a.pct - 0.6, 0.4)}`}
                strokeDashoffset={-a.start}
                transform="rotate(-90 21 21)"
                className={swatch(MODALITY_SWATCH[a.key as keyof typeof MODALITY_SWATCH]).stroke}
              />
            ))}
        </svg>
        <Legend items={items} />
      </div>
    </ChartFigure>
  );
}

/* ─────────── Barra apilada al 100 % ─────────── */

export function StackedBar({
  slices,
  labels,
}: {
  slices: Ok["origin"];
  labels: Record<ChartSlice["key"], string>;
}) {
  const parts = withStarts(slices);
  const items = slices.map((s) => ({
    label: fill(G.origen.leyendaFila, {
      etiqueta: labels[s.key] ?? s.key,
      pct: s.pct,
      n: `${formatInt(s.count)} ${ofertas(s.count)}`,
    }),
    swatch: swatch(ORIGIN_SWATCH[s.key as keyof typeof ORIGIN_SWATCH]),
  }));
  return (
    <ChartFigure
      id="origen"
      description={G.origen.descripcion}
      head={[G.tabla.categoria, G.tabla.ofertas, G.tabla.porcentaje]}
      rows={slices.map((s) => [labels[s.key] ?? s.key, formatInt(s.count), formatPercent(s.pct)])}
    >
      <svg
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        role="img"
        aria-labelledby="barra-t barra-d"
        className="h-6 w-full overflow-hidden rounded-badge"
      >
        <SvgHead id="barra" title={G.origen.titulo} description={G.origen.descripcion} />
        {parts
          .filter((p) => p.pct > 0)
          .map((p) => (
            <rect
              key={p.key}
              x={p.start}
              width={p.pct}
              height="10"
              strokeWidth="0.6"
              className={`${swatch(ORIGIN_SWATCH[p.key as keyof typeof ORIGIN_SWATCH]).fill} stroke-surface`}
            />
          ))}
      </svg>
      <Legend items={items} />
    </ChartFigure>
  );
}

/* ─────────── Rango de sueldos ─────────── */

function RangeRow({ r }: { r: SalaryRange }) {
  const top = r.high * 1.1 || 1;
  const x = (v: number) => (v / top) * 100;
  const id = `rango-${r.currency}`;
  const text = `${fill(G.sueldos.desde, { monto: formatSalaryAmount(r.low, r.currency) })} · ${fill(G.sueldos.mediana, { monto: formatSalaryAmount(r.median, r.currency) })} · ${fill(G.sueldos.hasta, { monto: formatSalaryAmount(r.high, r.currency) })}`;
  return (
    <li className="flex min-w-0 flex-col gap-1">
      <span className="text-sm font-bold text-fg">
        {fill(G.sueldos.rango, { moneda: r.currency, n: formatInt(r.informed) })}
      </span>
      <svg
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        role="img"
        aria-labelledby={`${id}-t ${id}-d`}
        className="h-6 w-full overflow-hidden rounded-badge"
      >
        <SvgHead id={id} title={`${G.sueldos.svgTitulo} (${r.currency})`} description={text} />
        <rect width="100" height="10" className="fill-surface-muted" />
        <rect
          x={x(r.low)}
          width={Math.max(x(r.high) - x(r.low), 1)}
          height="10"
          className={swatch(0).fill}
        />
        <rect x={Math.min(x(r.median), 99)} width="1.2" height="10" className="fill-surface" />
      </svg>
      <span className="break-words text-sm text-fg">{text}</span>
    </li>
  );
}

export function SalaryRanges({ ranges }: { ranges: readonly SalaryRange[] }) {
  return (
    <ChartFigure
      id="sueldos"
      description={G.sueldos.descripcion}
      head={[G.tabla.moneda, G.tabla.desde, G.tabla.mediana, G.tabla.hasta, G.tabla.casos]}
      rows={ranges.map((r) => [
        r.currency,
        formatSalaryAmount(r.low, r.currency),
        formatSalaryAmount(r.median, r.currency),
        formatSalaryAmount(r.high, r.currency),
        formatInt(r.informed),
      ])}
    >
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {ranges.map((r) => (
          <RangeRow key={r.currency} r={r} />
        ))}
      </ul>
    </ChartFigure>
  );
}
