import { createDb, requireDatabaseUrl } from "@job-search-os/db";
import {
  buildEvaluateCronResponse,
  checkBearerSecret,
  failedOutcomes,
  createDbBudgetAlertStore,
  createLogger,
  createPgQueue,
  EVALUATE_BUDGET_MS,
  parseLogDays,
  purgeExpired,
  purgeOrphanJobCards,
  purgePool,
  purgeStaleCvDrafts,
  runBudgetAlerts,
  runEvaluateWorker,
  safeDbError,
  spentLast24hUsd,
} from "@job-search-os/adapters";
import { readCap } from "@job-search-os/pipeline";
import { NextResponse } from "next/server";
import { serviceLlm } from "@/lib/llm-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Mensajes de la cola que procesa cada corrida (cada 6 h). Subió de 20 a 50 con el pool (ronda 37).
 * Default; operable con `EVALUATE_CRON_LIMIT` (entero positivo; inválido = 50).
 */
const EVALUATE_LIMIT_DEFAULT = 50;

/**
 * Worker de evaluación: lo dispara .github/workflows/cron.yml cada 6 hs, después de la ingesta
 * (docs/DEPLOY.md).
 * Procesa hasta EVALUATE_CRON_LIMIT mensajes de la cola evaluate_job. Protegido por CRON_SECRET.
 */
export async function GET(request: Request): Promise<NextResponse> {
  if (
    !checkBearerSecret({
      authorization: request.headers.get("authorization"),
      expected: process.env.CRON_SECRET,
    })
  ) {
    return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  }

  const { db, close } = createDb(requireDatabaseUrl({ purpose: "service" }), { max: 2 });
  const logger = createLogger({ cron: "evaluate" });
  try {
    // Si el worker lanza, las purgas de abajo corren igual (incluye los intentos de login vencidos, que se
    // purgan en la corrida de retención) y recién después responde 500.
    let summary: Awaited<ReturnType<typeof runEvaluateWorker>> | null = null;
    try {
      const llm = serviceLlm(db, logger);
      summary = await runEvaluateWorker(
        { db, llm, queue: createPgQueue(db), logger },
        {
          limit: readCap(process.env, "EVALUATE_CRON_LIMIT", EVALUATE_LIMIT_DEFAULT, {
            kind: "int",
          }),
          budgetMs: EVALUATE_BUDGET_MS,
        },
      );
    } catch (error) {
      logger.error({ err: safeDbError(error) }, "cron evaluate falló");
    }
    // El detalle (ids y mensaje) va al log del servidor; la respuesta es pública (cron.yml): JS-110
    for (const f of summary ? failedOutcomes(summary.outcomes) : []) {
      logger.warn(
        { job_id: f.jobId, category: f.category, err: f.message },
        "evaluación fallida en el cron",
      );
    }
    // Purga de filas técnicas vencidas (JS-107): si falla, el cron no se rompe. La respuesta pública lleva solo el total; el desglose va al log.
    let purged: number | null = null;
    try {
      const detail = await purgeExpired(db, {
        now: new Date(),
        logDays: parseLogDays(process.env.LEGAL_LOG_DAYS, "LEGAL_LOG_DAYS"),
        inboundRawDays: parseLogDays(
          process.env.INBOUND_RAW_RETENTION_DAYS,
          "INBOUND_RAW_RETENTION_DAYS",
        ),
      });
      purged = detail.tokens + detail.llmCalls + detail.queue + detail.rejections;
      logger.info({ purged: detail }, "purga de retención");
    } catch (error) {
      logger.error({ err: safeDbError(error) }, "purga de retención falló");
    }
    // Retención del pool global (30 días desde la última vez visto): en su propio try, no rompe el cron.
    // La respuesta pública lleva solo el conteo de avisos.
    let purgedPool: number | null = null;
    try {
      const detail = await purgePool(db);
      purgedPool = detail.jobs;
      logger.info({ purged_pool: detail }, "purga del pool");
    } catch (error) {
      logger.error({ err: safeDbError(error) }, "purga del pool falló");
    }
    // Borradores del CV sin uso hace 30 días (R33-02) y fichas del aviso huérfanas (R31, ADR-048). Cada una en su
    // propio try: si falla, el cron no se rompe. La respuesta pública lleva solo los conteos.
    let purgedCvDrafts: number | null = null;
    try {
      purgedCvDrafts = await purgeStaleCvDrafts(db);
      logger.info({ purged_cv_drafts: purgedCvDrafts }, "purga de borradores del CV");
    } catch (error) {
      logger.error({ err: safeDbError(error) }, "purga de borradores del CV falló");
    }
    let purgedJobCards: number | null = null;
    try {
      purgedJobCards = await purgeOrphanJobCards(db);
      logger.info({ purged_job_cards: purgedJobCards }, "purga de fichas huérfanas");
    } catch (error) {
      logger.error({ err: safeDbError(error) }, "purga de fichas huérfanas falló");
    }
    // Alertas de presupuesto (R7-1): email a ADMIN_EMAILS al pasar el 70, 85 o 95 % del tope, una vez por
    // umbral y por día. En su propio try: no rompe el cron. La respuesta pública lleva solo los umbrales.
    let budgetAlerted: number[] | null = null;
    try {
      const now = new Date();
      const alerts = await runBudgetAlerts({
        store: createDbBudgetAlertStore(db),
        spentUsd: spentLast24hUsd(db, now),
        env: process.env,
        now,
        logger,
      });
      budgetAlerted = alerts.alerted;
    } catch (error) {
      logger.error({ err: safeDbError(error) }, "alertas de presupuesto fallaron");
    }
    if (!summary) return NextResponse.json({ ok: false, error: "worker falló" }, { status: 500 });
    return NextResponse.json({
      ...buildEvaluateCronResponse(summary),
      budgetAlerted,
      stopped_by_budget: summary.stopped === "budget",
      purged,
      purgedPool,
      purgedCvDrafts,
      purgedJobCards,
    });
  } catch (error) {
    logger.error({ err: safeDbError(error) }, "cron evaluate falló");
    return NextResponse.json({ ok: false, error: "worker falló" }, { status: 500 });
  } finally {
    await close();
  }
}
