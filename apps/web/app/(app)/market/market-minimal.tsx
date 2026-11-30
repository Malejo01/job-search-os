import { buildMarketCharts, type MarketMinimal } from "@job-search-os/pipeline";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClasses, cardClasses } from "@/components/ui";
import { MERCADO_TEXTOS as T } from "@/lib/textos-rediseno";
import { BigNumbers, Donut, SalaryRanges, SkillsRanking, StackedBar } from "./charts/charts";

/**
 * `/market` mínimo (R34-03) con gráficos (R35-04). Server Component: una sola página, cuatro bloques y cada uno
 * termina en una acción. Cada gráfico es SVG armado en el servidor (`./charts/charts.tsx`), lleva sus números en
 * texto y una tabla con los mismos datos. Con menos de 10 avisos no hay gráfico: solo los números y el aviso de
 * que todavía hay pocos datos.
 */
const NF = new Intl.NumberFormat("es-AR");

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
const ofertas = (n: number) => (n === 1 ? "oferta" : "ofertas");

/** «2026-11-27T12:00:00Z» -> «27/11/2026» */
const dateOf = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

function Block({
  title,
  testId,
  market,
  action,
  children,
}: {
  title: string;
  testId: string;
  market: MarketMinimal;
  action: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      data-testid={testId}
      className={cardClasses({ padding: "md", className: "flex min-w-0 flex-col gap-3" })}
    >
      <h2 className="text-base font-bold">{title}</h2>
      {children}
      <p className="text-sm text-fg-muted">
        {fill(T.fuente, {
          n: NF.format(market.vigentes),
          avisos: market.vigentes === 1 ? T.avisoUno : T.avisoVarios,
          fecha: dateOf(market.asOf),
        })}
      </p>
      <div>{action}</div>
    </section>
  );
}

function ActionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={buttonClasses({ variant: "secondary", className: "w-full sm:w-auto" })}
    >
      {children}
    </Link>
  );
}

export function MarketMinimalView({ market, label }: { market: MarketMinimal; label: string }) {
  const { vigentes } = market;

  if (vigentes === 0) {
    return (
      <p
        data-testid="market-vacio"
        className="rounded-container bg-surface px-6 py-8 text-center text-sm text-fg-muted"
      >
        {fill(T.vacio, { carrera: label })}
      </p>
    );
  }

  const built = buildMarketCharts(market);
  const charts = built.level === "ok" ? built : null;
  const modalityLabels = {
    remoto: T.modalidad.remoto,
    hibrido: T.modalidad.hibrido,
    presencial: T.modalidad.presencial,
    desconocida: T.modalidad.desconocida,
  };
  const originLabels = {
    tomable: T.modalidad.tomable,
    noDice: T.modalidad.noDice,
    otros: T.modalidad.otros,
  };

  return (
    <div className="flex flex-col gap-4">
      <Block
        title={T.ofertas.titulo}
        testId="market-ofertas"
        market={market}
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <ActionLink href="/jobs?pais=1">{T.ofertas.verOfertas}</ActionLink>
            <ActionLink href="/jobs?pais=1&inicio=1">{T.ofertas.verParaEmpezar}</ActionLink>
          </div>
        }
      >
        {charts ? (
          <BigNumbers charts={charts} />
        ) : (
          <ul className="flex flex-col gap-1 text-base">
            <li>{fill(T.ofertas.hay, { n: NF.format(vigentes), ofertas: ofertas(vigentes) })}</li>
            <li>{fill(T.ofertas.podesTomar, { n: NF.format(market.tomables) })}</li>
            <li>{fill(T.ofertas.paraEmpezar, { n: NF.format(market.paraEmpezar) })}</li>
          </ul>
        )}
        <p className="text-sm text-fg-muted">{T.ofertas.nota}</p>
      </Block>

      {charts ? null : (
        <p role="note" data-testid="market-pocos" className="text-sm text-fg-muted">
          {T.pocos}
        </p>
      )}

      <Block
        title={T.habilidades.titulo}
        testId="market-habilidades"
        market={market}
        action={<ActionLink href="/settings/skills">{T.habilidades.cargar}</ActionLink>}
      >
        {!charts ? null : charts.skills.top.length === 0 ? (
          <p className="text-sm text-fg-muted">{T.habilidades.sinDatos}</p>
        ) : (
          <>
            <p className="text-sm text-fg">
              {fill(T.habilidades.resumen, {
                n: charts.skills.tieneN,
                total: charts.skills.top.length,
              })}
            </p>
            <SkillsRanking charts={charts} />
          </>
        )}
      </Block>

      <Block
        title={T.modalidad.titulo}
        testId="market-modalidad"
        market={market}
        action={<ActionLink href="/jobs?modalidad=remoto">{T.modalidad.ver}</ActionLink>}
      >
        {!charts ? null : (
          <>
            <Donut slices={charts.modality} labels={modalityLabels} />
            <h3 className="text-sm font-bold">{T.modalidad.desdeTitulo}</h3>
            <StackedBar slices={charts.origin} labels={originLabels} />
          </>
        )}
      </Block>

      <Block
        title={T.sueldos.titulo}
        testId="market-sueldos"
        market={market}
        action={<ActionLink href="/jobs">{T.sueldos.ver}</ActionLink>}
      >
        {!charts ? null : market.salary.withSalary === 0 ? (
          <p className="text-sm text-fg-muted">{T.sueldos.ninguno}</p>
        ) : (
          <>
            <p className="text-sm text-fg-muted">{T.sueldos.explicacion}</p>
            {charts.salary.length === 0 ? (
              <p className="text-sm text-fg">{T.sueldos.pocos}</p>
            ) : (
              <SalaryRanges ranges={charts.salary} />
            )}
            {market.salary.hiddenCurrencies > 0 && charts.salary.length > 0 ? (
              <p className="text-sm text-fg-muted">{T.sueldos.ocultas}</p>
            ) : null}
          </>
        )}
      </Block>
    </div>
  );
}
