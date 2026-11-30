import { readCareerCoverageJobs } from "@job-search-os/adapters";
import type { Db } from "@job-search-os/db";
import {
  BETA_LAUNCH_ROLE_KEYS,
  careerCoverage,
  type CareerCoverageRow,
} from "@job-search-os/pipeline";
import { sql } from "drizzle-orm";
import { getOpenCareers } from "./careers-open";
import { withUser } from "./db";
import { canViewRecorrido } from "./recorrido-access";

/**
 * Lecturas de `/equipo` (R35-06). Solo lectura y solo servidor. Cada una vuelve a comprobar `canViewRecorrido`
 * (la página ya lo hizo: defensa en profundidad) y falla cerrado: ante cualquier duda devuelve `ok: false`.
 *
 * La cobertura sale de una consulta sobre el pool global (`public_jobs`), igual que la del admin pero sin pedir
 * rol de admin: son números por carrera, nunca avisos ni datos de personas. Las carreras abiertas salen de la
 * misma función pública que usa el alta (`careers_open_list`).
 */
export type EquipoCobertura =
  | {
      ok: true;
      rows: CareerCoverageRow[];
      /** Carreras abiertas; `null` si no se pudo leer (no se asume nada). */
      abiertas: string[] | null;
      generatedAt: Date;
    }
  | { ok: false };

export async function getEquipoCobertura(userId: string): Promise<EquipoCobertura> {
  try {
    if (!(await canViewRecorrido(userId))) return { ok: false };
    const now = new Date();
    const [jobs, abiertas] = await Promise.all([
      withUser(userId, async (tx) => {
        await tx.execute(sql`set local statement_timeout = '3s'`);
        return readCareerCoverageJobs(tx as unknown as Db, BETA_LAUNCH_ROLE_KEYS, now);
      }),
      getOpenCareers(),
    ]);
    return {
      ok: true,
      rows: careerCoverage(BETA_LAUNCH_ROLE_KEYS, jobs, now),
      abiertas,
      generatedAt: now,
    };
  } catch {
    return { ok: false };
  }
}
