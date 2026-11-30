import { notFound, redirect } from "next/navigation";
import { isUuid } from "@/lib/ids";

export const dynamic = "force-dynamic";

/**
 * R35-05: «Preparar mi postulación» ya no es una página aparte: vive en la pestaña Postularme del detalle
 * (`/jobs/[id]?tab=postularme`). La ruta vieja sigue respondiendo para no romper links ni marcadores: redirige y
 * conserva los parámetros que traiga (por ejemplo `plantilla`). Un id que no es un UUID da 404, como antes. Los
 * permisos y el 404 de una oferta ajena los resuelve el detalle.
 */
export default async function PostularRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const sp = await searchParams;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === "tab") continue;
    if (typeof v === "string") q.set(k, v);
  }
  q.set("tab", "postularme");
  redirect(`/jobs/${id}?${q.toString()}`);
}
