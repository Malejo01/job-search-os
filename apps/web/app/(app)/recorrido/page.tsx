import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses } from "@/components/ui";
import { canViewRecorrido } from "@/lib/recorrido-access";
import { loadRecorridoTargets } from "@/lib/recorrido-targets";
import { parseEstadoFiltro } from "@/lib/equipo-informe";
import { INFORME_REVISION_DATOS } from "@/lib/informe-revision-datos";
import { puntosDePantalla, RECORRIDO_SCREENS, resolveOpen } from "@/lib/recorrido";
import { requireUserId } from "@/lib/session";
import { INFORME_TEXTOS } from "@/lib/textos-rediseno";
import {
  RECORRIDO_INFORME_TEXTOS as INFORME_TEXTOS_R,
  RECORRIDO_TEXTOS as T,
} from "@/lib/textos-recorrido";
import { RecorridoList, type RecorridoItem } from "./recorrido-list";
import { TareasNuevas } from "./tareas-nuevas";
import { TuInforme } from "./tu-informe";

export const metadata = { title: T.title, robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Recorrido para revisar (R26-03): la lista de pantallas que miran Ani y los testers. Solo admins y
 * testers (`canViewRecorrido`, comprobado en el servidor antes de leer nada); el resto recibe el 404. «Abrir»
 * lleva a la pantalla real con los datos de quien revisa: la primera oferta y la primera simulación se
 * resuelven acá, con su sesión (RLS), y al cliente solo llegan los links. Server Component; el progreso y
 * «Comentar esta pantalla» viven en `RecorridoList`.
 */
export default async function RecorridoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const userId = await requireUserId();
  if (!(await canViewRecorrido(userId))) notFound();
  const targets = await loadRecorridoTargets(userId);
  // R35-07: `?estado=` filtra «Tu informe»; sin el parámetro solo se ven las cuentas, y un valor raro cae en «todos»
  const { estado } = await searchParams;
  const filtro = estado === undefined ? null : parseEstadoFiltro(estado);

  const items: RecorridoItem[] = RECORRIDO_SCREENS.map((screen) => {
    const { href, resolved } = resolveOpen(screen, targets);
    const puntos = puntosDePantalla(screen.route, INFORME_REVISION_DATOS).length;
    return {
      ...screen,
      href,
      // Si falta algo para abrirla, se explica cómo llegar; las demás aclaraciones se muestran siempre
      showHowTo: !resolved || screen.open.kind === "route" || screen.open.kind === "primer-uso",
      // Estado por pantalla: hay puntos del informe sobre ella
      revisada:
        puntos > 0 ? INFORME_TEXTOS_R.revisada.replace("{fecha}", INFORME_TEXTOS_R.fecha) : null,
    };
  });

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-title font-bold">{T.title}</h1>
        <p className="text-fg-muted">{T.intro}</p>
        {/* R29-03: el informe largo (testers y admins; esta página ya es solo para ellos) */}
        <div className="flex flex-col items-start gap-1">
          <Link
            href="/recorrido/informe"
            data-testid="recorrido-informe-link"
            className={buttonClasses({ variant: "secondary" })}
          >
            {INFORME_TEXTOS.recorridoLink}
          </Link>
          <p className="text-sm text-fg-muted">{INFORME_TEXTOS.recorridoHint}</p>
        </div>
      </div>
      <TareasNuevas />
      <TuInforme filtro={filtro} />
      <RecorridoList userId={userId} items={items} />
    </div>
  );
}
