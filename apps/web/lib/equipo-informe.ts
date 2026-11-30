import {
  INFORME_REVISION_DATOS,
  type InformeEstado,
  type InformePunto,
} from "./informe-revision-datos";

/**
 * Lógica pura del bloque «El informe de la revisora» de `/equipo` (R35-06): el filtro por estado de la URL y las
 * cuentas. Sin I/O. Un valor desconocido de `?estado=` cae en «todos» (lo más amplio, que es solo lectura).
 */
export const INFORME_ESTADOS: readonly InformeEstado[] = [
  "hecho",
  "hecho_diferencia",
  "parcial",
  "pendiente",
  "despues",
  "decision",
];

export function parseEstadoFiltro(raw: string | string[] | undefined): InformeEstado | "todos" {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return INFORME_ESTADOS.find((e) => e === value) ?? "todos";
}

export function filtrarPuntos(
  rows: readonly InformePunto[],
  filtro: InformeEstado | "todos",
): InformePunto[] {
  return filtro === "todos" ? [...rows] : rows.filter((r) => r.estado === filtro);
}

export function contarPorEstado(
  rows: readonly InformePunto[] = INFORME_REVISION_DATOS,
): Record<InformeEstado, number> {
  const out: Record<InformeEstado, number> = {
    hecho: 0,
    hecho_diferencia: 0,
    parcial: 0,
    pendiente: 0,
    despues: 0,
    decision: 0,
  };
  for (const r of rows) out[r.estado] += 1;
  return out;
}
