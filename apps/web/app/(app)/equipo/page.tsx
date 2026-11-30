import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UsageByCareerPanel } from "@/app/(app)/admin/metricas/usage-by-career-panel";
import { CoberturaPanel } from "@/app/(app)/admin/cobertura/cobertura-panel";
import { getEquipoCobertura } from "@/lib/equipo-data";
import { parseEstadoFiltro } from "@/lib/equipo-informe";
import { canViewRecorrido } from "@/lib/recorrido-access";
import { requireUserId } from "@/lib/session";
import { EQUIPO_TEXTOS as T } from "@/lib/textos-equipo";
import { getUsageByCareer } from "@/lib/usage-by-career";
import { InformeBloque } from "./informe-bloque";

export const metadata: Metadata = { title: T.title, robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Panel de equipo (R35-06), de solo lectura. Lo ven quienes ven `/recorrido` (admins y testers, `canViewRecorrido`):
 * sin sesión se va al login y sin el permiso, o ante cualquier error del chequeo, es un 404. Cuatro bloques:
 * cobertura por carrera (con cuáles están abiertas), uso agregado por carrera (con la regla de «menos de 3»),
 * el informe de la revisora y qué cambió.
 *
 * Nunca: emails, nombres, costos de modelos, variables, invitaciones, planes ni nada que modifique datos. Esta
 * página y todo lo que importa no tienen formularios, botones ni Server Actions (lo comprueba
 * `test/equipo-solo-lectura.test.ts`). Server Component, sin JavaScript propio en el navegador.
 */
export default async function EquipoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const userId = await requireUserId();
  // Si el chequeo rompe, cuenta como «no»
  const allowed = await canViewRecorrido(userId).catch(() => false);
  if (!allowed) notFound();

  const params = await searchParams;
  const filtro = parseEstadoFiltro(params.estado);
  const [cobertura, usage] = await Promise.all([
    getEquipoCobertura(userId),
    getUsageByCareer(userId),
  ]);

  return (
    <div data-testid="equipo" className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-title font-bold">{T.title}</h1>
        <p className="text-fg-muted">{T.intro}</p>
      </div>

      <section
        aria-labelledby="equipo-cobertura"
        data-testid="equipo-cobertura"
        className="flex flex-col gap-3"
      >
        <h2 id="equipo-cobertura" className="text-base font-bold">
          {T.bloques.cobertura}
        </h2>
        <p className="text-sm text-fg-muted">{T.cobertura.intro}</p>
        {cobertura.ok ? (
          <CoberturaPanel rows={cobertura.rows} readOnly abiertas={cobertura.abiertas} />
        ) : (
          <p role="status" className="text-sm text-fg-muted">
            {T.cobertura.sinDatos}
          </p>
        )}
      </section>

      <section
        aria-labelledby="equipo-uso"
        data-testid="equipo-uso"
        className="flex flex-col gap-3"
      >
        <h2 id="equipo-uso" className="text-base font-bold">
          {T.bloques.uso}
        </h2>
        {usage.ok ? (
          <UsageByCareerPanel result={usage} />
        ) : (
          <p role="status" className="text-sm text-fg-muted">
            {usage.reason === "no_admin" ? T.uso.soloAdmins : T.uso.sinDatos}
          </p>
        )}
      </section>

      <InformeBloque filtro={filtro} />

      <section
        aria-labelledby="equipo-cambios"
        data-testid="equipo-cambios"
        className="flex flex-col gap-3 rounded-card bg-surface p-4"
      >
        <h2 id="equipo-cambios" className="text-base font-bold">
          {T.bloques.cambios}
        </h2>
        <p className="text-sm text-fg-muted">{T.cambios.intro}</p>
        <ul className="m-0 flex list-none flex-col p-0">
          {T.cambios.items.map((c) => (
            <li key={c.tanda} className="flex min-w-0 gap-3 border-t border-line py-2 text-sm">
              <strong className="shrink-0 text-fg">{c.tanda}</strong>
              <span className="min-w-0 break-words text-fg">{c.linea}</span>
              <span className="ml-auto shrink-0 text-fg-muted">{c.fecha}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
