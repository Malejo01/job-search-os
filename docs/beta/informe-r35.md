# Informe de la tanda R35 «Pantallas más claras» (30/11)

Plan: `docs/beta/plan-r35.md`. Pasos manuales: `docs/beta/pasos-manuales-r35.md`. Backlog: bloque 53. Equipo: tres teammates (oferta, cv y panel) y el lead. USD 0 en modelos, sin migraciones, sin variables, sin dependencias nuevas, nada contra Neon, Vercel ni Resend, ningún merge.

## 1. Qué cambió

| Ticket | Qué hace | Rama |
|---|---|---|
| R35-01 | `/jobs/{id}` con encabezado fijo que se compacta al scrollear y cuatro pestañas en la URL (`?tab=`): Resumen, Requisitos, Habilidades y Postularme, con su número cuando suma. Patrón ARIA con foco itinerante y flechas; sin JavaScript son links. La página arma solo el panel activo en el servidor. En el celular, la barra de salida queda fija abajo | `ronda/r35-01-detalle` |
| R35-02 | Tres plantillas del CV legibles por sistemas de selección (Clásica, Moderna y Compacta), iguales en PDF y DOCX, con el serializador propio (Times y Times-Bold, líneas y color). `plantilla=` en `/api/cv/pdf`, `/api/cv/docx` y la descarga de la oferta; por defecto, Clásica. ADR-050 | `ronda/r35-02-plantillas` |
| R35-03 | «Tu CV» como editor: franja del diagnóstico arriba; desde 1024 px, secciones plegables con su estado a la izquierda y vista previa fija a la derecha con plantilla, idioma y descargas; en el celular, Editar · Ver · Descargar. La vista previa usa la plantilla elegida. El inglés solo no cuenta como algo cargado: quien solo hizo el alta ve la puerta «Tengo CV / No tengo CV» | `ronda/r35-03-cv-editor` |
| R35-04 | `/market` con gráficos en SVG del servidor: cifras, ranking de habilidades con «Ya la tenés», dona de modalidad, barra apilada al 100 % y rango de sueldos. Cada uno con título, descripción y «Ver como tabla»; nunca el color solo. Animación de entrada con `prefers-reduced-motion` | `ronda/r35-04-mercado` |
| R35-05 | Todo «Preparar mi postulación» (revisar, adaptar, versiones, descarga, formulario y pasos finales) dentro de la pestaña Postularme, con selector de plantilla. `/jobs/{id}/postular` redirige a `?tab=postularme` | `ronda/r35-05-postularme` |
| R35-06 | `/equipo`, panel de solo lectura para admins y testers (`canViewRecorrido`, 404 para el resto): cobertura por carrera sin acciones, uso por carrera con la regla de «menos de 3», el estado de los 159 puntos del informe de revisión con filtro, y la línea de tiempo de las tandas. «Equipo» en el menú | `ronda/r35-06-equipo` |
| R35-07 | `/recorrido` al día: «Revisada en tu informe del 26/11» por pantalla, bloque «Tu informe» con filtro por estado y link a cada pantalla, seis tareas nuevas y cuatro pantallas nuevas. Los datos salen de un archivo generado desde `docs/beta/verificacion-informe-ani.md` (script en `apps/web/scripts/` y test que falla si se desfasan) | `ronda/r35-07-recorrido` |
| R35-08 | Calidad: auditoría de legibilidad y axe de las pantallas tocadas (e2e 486), arreglos que salieron de ahí, capturas antes y después (489), First Load y suites en verde | `ronda/r35-08-calidad` |

**Nada se perdió al reorganizar:** cada ticket tiene su tabla «Qué había y dónde quedó» en los informes de los teammates. Lo que esta tabla de verificación ubicaba en «`/jobs/{id}`, Requisitos» ahora está en la pestaña Requisitos.

## 2. Cómo se probó

- **Unitarios:** pipeline 328 archivos y 7495 tests en verde; web 78 archivos y 688 tests en verde. Typecheck de pipeline y de web en 0. Lint sin errores (un aviso viejo en `feedback-button.tsx`) y prettier limpio.
- **Tests primero** en pipeline: `job-detail-tabs` (17), `cv-out/template` (53; 15 en rojo antes de implementar), `cv-screen` (26; 11 en rojo antes) y `market-charts` (24).
- **e2e nuevos, en la base local, de a un spec:** 460 (pestañas: mouse, teclado, entrada directa, sin JavaScript, 390 px, sin evaluar) 8/8; 461 (Postularme) 4/4; 468 (plantillas por la ruta) en verde; 469 (editor del CV) 7/7; 476 (gráficos) 4/4; 477 (`/equipo`) 6/6; 478 (recorrido) 6/6.
- **e2e viejos adaptados o revisados:** 02, 41, 47, 62, 63, 85, 89, 90, 420, 421 y 452 en verde.
  - **36 y 81:** fallan solo en local por causas conocidas de antes de la tanda: el 36 necesita a la persona A como admin («Proponer otro puntaje»; en el CI lo es) y el 81 usa una habilidad que falta en la taxonomía vieja de la base local.
  - **79:** fallaba porque la valoración pasó a la pestaña Requisitos; se arregló el spec (Tab hasta la pestaña activa y flecha derecha), pero no se volvió a correr en local.
  - **Sin correr en local** (el sistema cortó la corrida por falta de memoria y no se relanzó): 153, 155, 187, 200, 235 a 238, 240, 300, 359 a 361, 378, 382, 428, 429 y 445. Quedan para el CI del PR.
- **Auditoría 486** (método del 440: texto de menos de 12 px, opacidad, alfa, desborde y todas las reglas de axe; claro y oscuro, 390 y 1280 px, zoom 100 y 200 %): el detalle en sus cuatro pestañas, la oferta sin evaluar, `/market`, `/recorrido` y `/equipo` dan 0 hallazgos. En «Tu CV» salieron texto de 9 a 10 px en la vista previa, desborde por los paneles de ayuda cerrados y por las pestañas, y una región con scroll sin foco: arreglado. Queda un desborde de 5 a 13 px de dos botones de la R33, solo con una ventana de menos de 200 px.
- **Capturas** antes y después a 390 y 1280 px, en claro y oscuro, en la carpeta privada de capturas de la tanda. En la base local la persona de las capturas no tiene carrera, así que `/market` muestra «Elegí tu carrera»; los gráficos con datos los cubre el 476.
- **Seguridad** (revisión de solo lectura): 0 altos, 0 medios, 2 bajos y 5 informativos; ninguno bloquea. Los bajos: `/api/cv/docx` sin límite de ritmo (ya era así) y un nombre de documento que ya estaba en `main`.

## 3. First Load (build como el del CI, contra `main` 639b503)

| Ruta | Antes | Después | Por qué |
|---|---|---|---|
| `/jobs/[id]` | 150 kB | 181 kB | Framer Motion para el cambio de pestaña (el plan lo pide) y el panel de Postularme, que antes cargaba `/jobs/[id]/postular` |
| `/jobs/[id]/postular` | 108 kB | 103 kB | Ahora solo redirige |
| `/cv` | 124 kB | 124 kB | — |
| `/market` | 106 kB | 132 kB | Framer Motion para la animación de entrada de los gráficos (el plan lo pide) |
| `/recorrido` | 126 kB | 127 kB | — |
| `/equipo` | — | 107 kB | Ruta nueva, sin JavaScript propio |

Las dos subas pasan los 2 kB del presupuesto y quedan justificadas por el plan; si se prefiere bajar el peso, la animación puede pasar a CSS con `prefers-reduced-motion` (decisión para el responsable).

## 4. Decisiones (lo más simple que falla cerrado)

1. Pestaña desconocida → Resumen; plantilla desconocida → Clásica; vista o sección desconocida → la de siempre; estado del informe desconocido → todos.
2. La aclaración fija y «Cómo calculamos la afinidad» quedan en Resumen, junto al número; la valoración, en Requisitos.
3. La barra de salida del celular queda fija abajo (en el detalle no hay barra de navegación).
4. «Ir a postularme» no se repite al final de la pestaña Postularme: está en el encabezado o en la barra fija.
5. La puerta de «Tu CV»: sin migración no se sabe de dónde vino el inglés; un CV con solo el inglés cuenta como vacío.
6. `/equipo`: el uso por carrera sigue siendo solo para admins (la función de la base lo exige); un tester ve el aviso. Abrirlo pide la migración 0094 con la RLS 0078.
7. `/market`: tres categorías reales en «Desde dónde» y la mitad central en sueldos, que es lo que calcula el pipeline hoy.
8. La vista previa del CV nunca baja de 12 px en pantalla, aunque la hoja escalada quede un poco distinta del PDF.

## 5. Carril rojo

Las tres rutas de descarga del CV (`app/api/cv/pdf/route.ts`, `app/api/cv/docx/route.ts` y `jobs/[id]/postular/descargar/route.ts`), `apps/web/lib/route-access.ts`, `apps/web/lib/admin-routes.ts` y `apps/web/app/(app)/recorrido/page.tsx`. El PR de cierre es rojo entero: lo mergea el responsable.
