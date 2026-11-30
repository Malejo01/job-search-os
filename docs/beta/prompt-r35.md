Tanda R35 «Pantallas más claras». Armá un **EQUIPO DE AGENTES** con 3 teammates y vos como lead. La especificación es `docs/beta/plan-r35.md`: leela entera antes de empezar.

- **Base:** `git fetch origin && git switch -c ronda/r35-trabajo origin/ronda/r35-base`. Es `main` con la cadena R30 a R34 y las purgas (#572 y #573), ya en producción, más estos dos documentos.
- **Ramas:** `ronda/r35-NN-<nombre>`. **e2e:** 460 a 489. **BACKLOG:** bloque 53. **ADR:** desde el 050. **Migraciones:** no hace falta ninguna. Si un ticket la necesita, va la 0094 con la RLS 0078, y lo anotás.
- **Mecánica:** la de las tandas anteriores (`ops/rondas/r22-tanda/prompt-r22-r21.md` §0 y §1 y `ops/rondas/r17-tanda/reglas-equipo.md`). Escribí `ops/rondas/r35-tanda/reglas-equipo.md` y seguimiento en `ops/rondas/r35-tanda/seguimiento.md`.

No pares a preguntar: ante la duda, lo más simple que falle cerrado, anotado en el informe.

## Reglas propias de esta tanda

- **Memoria de la máquina, obligatorio:** un solo teammate con tests pesados por vez (e2e, integración, build o suite completa). Los e2e, de a un spec. Vitest con `--maxWorkers=4`, turbo con `--concurrency=2` y Playwright con un worker. Cerrá a los teammates que no estén trabajando. La sesión ya tiene `NODE_OPTIONS=--max-old-space-size=8192`.
- **Ningún modelo:** USD 0, todo con el modelo simulado.
- **Server Components por defecto:** las pestañas viven en la URL y la página se arma en el servidor. Framer Motion solo en client components chicos.
- **Sin dependencias nuevas,** tampoco para los gráficos (SVG propio) ni para el PDF (serializador propio, ADR-049).
- **Nada se pierde al reorganizar:** todo lo que hoy está en el detalle y en «Tu CV» tiene que seguir en algún lugar de la pantalla nueva. Antes de mover algo, listá qué hay y dónde va a quedar en el informe del ticket.
- **Diseño:** la voz de `docs/MARCA.md`, los tokens de `globals.css` y las reglas de legibilidad estrictas de la R34 (nada debajo de 12 px, sin transparencias en texto). Para cada pantalla, capturas antes y después a 390 y 1280 px, en claro y en oscuro, en `ops/capturas/r35/`.
- **Prohibido:** nada contra Neon, Vercel ni Resend; nada de merge; nunca se lee `fixtures-private/`. El informe de Ani es privado (`ops/rondas/r30-tanda/informe-ani.txt`): al repo pasan solo IDs y textos de interfaz.

## Equipo y tickets

| Teammate | Tickets en orden |
|---|---|
| **oferta** | R35-01 → R35-05 |
| **cv** | R35-02 → R35-03 |
| **panel** | R35-04 → R35-06 → R35-07 |

El lead hace R35-08 al final.

### R35-01 · Detalle de una oferta con pestañas (plan §2)
- Encabezado fijo que se compacta al scrollear, y las pestañas Resumen · Requisitos · Habilidades · Postularme, con `?tab=` en la URL y Resumen por defecto.
- Cada pestaña con su número cuando suma. Patrón ARIA de pestañas. Sin JavaScript, funcionan como links.
- La lógica que decide qué va en cada pestaña y los números de cada una va en `packages/pipeline`, con tests primero.
- e2e: cambiar de pestaña con el mouse y con el teclado, entrar directo con `?tab=requisitos`, sin JavaScript, a 390 px el encabezado no tapa el contenido, y antes de evaluar.

### R35-02 · Tres plantillas del CV (plan §3)
- **Composición** en `packages/pipeline/src/cv-out/`: un tipo `CvTemplate` (Clásica, Moderna y Compacta) con tipografía, tamaños, espaciado, color de acento y adornos.
- **PDF:** al serializador se suman Times y Times-Bold, líneas y color.
- **DOCX:** las mismas plantillas.
- **Tests primero:**
  - las tres plantillas devuelven texto extraíble en el orden de lectura;
  - una sola columna (ningún bloque de texto al lado de otro);
  - acentos y eñes bien;
  - la Compacta entra en una hoja con el CV de ejemplo largo;
  - los links se pueden tocar.
- El parámetro `plantilla` en la URL y en las rutas de descarga (`/api/cv/pdf`, `/api/cv/docx` y la descarga de la oferta). Por defecto, Clásica.
- ADR-050.
- **Pasos manuales:** abrir las tres plantillas en tres lectores y pasarlas por un lector de ATS gratuito.

### R35-03 · «Tu CV» como editor con vista previa (plan §4)
- La franja del diagnóstico arriba. En la computadora, dos columnas: secciones plegables con su estado a la izquierda, y vista previa fija con el selector de plantilla, el idioma y las descargas a la derecha. En el celular, pestañas Editar · Ver · Descargar.
- La vista previa usa la misma composición que el PDF.
- **La puerta:** el inglés del alta no cuenta como «algo cargado». Hay que cambiar `cvScreen` en `packages/pipeline`, con tests primero.
- e2e: editar una sección y ver el cambio en la vista previa, cambiar de plantilla, descargar, los tres estados de la pantalla y la puerta visible para una cuenta que solo hizo el alta.

### R35-04 · Gráficos de `/market` (plan §5)
- Componentes SVG del servidor: cifra con tendencia, ranking de barras con la marca «Ya la tenés», dona, barra apilada al 100 % y rango de sueldos.
- Los cálculos van en `packages/pipeline`, con tests primero: porcentajes que suman 100, redondeo y el mínimo de casos.
- «Ver como tabla» en cada gráfico. Colores que pasan contraste en claro y en oscuro, siempre con etiqueta.
- Animación de entrada con Framer Motion que respeta `prefers-reduced-motion`.
- e2e: los cinco bloques con datos, con menos de 10 avisos y sin JavaScript.

### R35-05 · El detalle y «Preparar mi postulación» en la pestaña Postularme
- Todo lo de la R34-02 (revisar, adaptar, versiones y descarga) adentro de la pestaña, con el selector de plantilla de la R35-02.
- Revisá que el botón fijo del celular y el de la pestaña no se pisen.
- e2e: el 445 (ensayo de punta a punta) adaptado a las pestañas.

### R35-06 · Panel de equipo `/equipo` (plan §6)
- Acceso con `canViewRecorrido`, falla cerrado. Cobertura por carrera en modo solo lectura (reusá `cobertura-panel.tsx`), uso agregado por carrera con la regla de «menos de 3», el estado del informe de Ani y la línea de tiempo de las tandas.
- **Seguridad:**
  - un test comprueba que la página no tiene formularios ni acciones de servidor;
  - otro, que una cuenta sin rol no entra;
  - ningún dato personal, costo ni variable.
- «Equipo» en el menú de testers.
- e2e: tester entra y ve todo sin botones de acción; persona común recibe un 404 o es redirigida.

### R35-07 · `/recorrido` al día (plan §7)
- Un script que genera `apps/web/lib/informe-revision-datos.ts` desde `docs/beta/verificacion-informe-ani.md` (ID, línea, estado y ruta), y un test que falla si quedan desfasados.
- **En el recorrido:**
  - el estado «Revisada en tu informe» por pantalla;
  - el bloque «Tu informe» con los 159 puntos y su filtro por estado;
  - las tareas nuevas en el orden del plan;
  - las pantallas nuevas.
- Los textos van en `textos-recorrido.ts`.
- e2e: el bloque «Tu informe» filtra y cada punto lleva a su pantalla.

### R35-08 · Calidad y cierre (lead)
- e2e de a uno, las auditorías de legibilidad 431 y 440 a 390 y 1280 px sobre las pantallas tocadas, axe, teclado y 360 px.
- Ninguna ruta tocada sube más de 2 kB de First Load sin justificar.
- **Cierre:**
  - la rama `ronda/r35-cierre`, publicada después del barrido de privacidad;
  - el bloque 53 del BACKLOG;
  - `docs/beta/informe-r35.md`;
  - `docs/beta/pasos-manuales-r35.md`;
  - `verificacion-informe-ani.md`, si cambió algo;
  - `ops/ESTADO.md` actualizado.
- Si el agente de privacidad no entrega su veredicto, dejá las ramas commiteadas sin publicar y anotalo: Claude lo revisa y publica.
- **No sigas con otra tanda.**
