# ADR-050: Tres plantillas del CV, legibles por sistemas de selección y sin foto

**Status:** Proposed · **Date:** 2026-11-30 · **Relacionada:** ADR-049, ADR-001

## Context
- El CV se descargaba con una sola forma. La revisión de diseño pidió que la persona pueda elegir una presentación más sobria, más moderna o más compacta, sin que cambie lo que dice el CV ni lo que lee un sistema de selección.
- El PDF y el DOCX salen del mismo modelo (`CvDocument`) y siguen saliendo de él: la plantilla solo decide tipografía, espacio y adornos.
- No hay dependencias nuevas (ADR-049): el PDF sigue con el serializador propio y el DOCX con el ZIP propio.

## Decision
1. **Tres plantillas** (`packages/pipeline/src/cv-out/template.ts`, pura y sin I/O), elegidas con `plantilla=clasica|moderna|compacta` en la URL. Cualquier otro valor cae en **Clásica** (falla cerrado, `parseCvTemplate`).
   - **Clásica:** Times (Times New Roman en el DOCX), cuerpo de 11 pt, nombre centrado, línea fina bajo cada título de sección, todo en negro. Márgenes de 20 mm.
   - **Moderna:** Helvetica (Calibri en el DOCX), cuerpo de 10,5 pt, nombre a la izquierda, línea gruesa bajo el encabezado y color de acento (azul oscuro) solo en el nombre, los títulos y la línea. Márgenes de 20 mm.
   - **Compacta:** Helvetica, cuerpo de 10 pt, nombre y puesto en una sola línea, líneas finas, espacios chicos. Márgenes de 18 mm. Está pensada para que un CV largo entre en una hoja A4; si no entra, sigue a una segunda página sin cortar una viñeta.
2. **Qué las hace legibles por sistemas de selección** (lo mismo en las tres, y por eso no es negociable al agregar una cuarta):
   - **Una sola columna**, sin tablas, cajas de texto, encabezados ni pies: el orden de lectura es el orden del archivo.
   - **Texto real**, no imagen: seleccionable y copiable (`Tj` en el PDF, `w:t` en el DOCX).
   - **Títulos de sección estándar** («Experiencia», «Educación», «Habilidades»…), sin pasarlos a mayúsculas ni reemplazarlos por íconos.
   - **Fuentes estándar** (Helvetica y Times en el PDF; Calibri y Times New Roman en el DOCX), sin incrustar: nunca queda un carácter sin fuente.
   - **Cuerpo negro** de 10 a 11 pt y **márgenes de 18 a 22 mm**. El color solo puede ir en el nombre y los títulos.
   - **Links reales:** anotaciones `/Link` tocables en el PDF e hipervínculos externos en el DOCX; la URL además se ve completa como texto.
   - Es «legible por sistemas de selección», no una promesa de compatibilidad con ningún sistema en particular.
3. **Sin foto.** Una imagen no aporta a la lectura automática, ocupa espacio, agrega un dato personal que quien postula no está obligada a dar y abre la puerta a sesgos en quien selecciona. Por eso no hay un campo ni un espacio reservado para foto en ninguna plantilla.
4. **Implementación.** `CvTemplate` define familia, tamaños por elemento, espaciado, interlineado, márgenes, color de acento y adornos. `layoutCvPdf(doc, plantilla)` y `buildCvDocx(doc, plantilla)` la reciben; sin plantilla, Clásica. El serializador PDF suma Times-Roman y Times-Bold (fuentes estándar, WinAnsi, sin incrustar), trazos de línea y color de relleno solo para nombre y títulos. Los anchos de Times son los de las métricas AFM estándar para ASCII; los símbolos raros usan un valor aproximado (solo mueve dónde se parte una línea).
5. **Rutas.** `/api/cv/pdf`, `/api/cv/docx` y la descarga de la oferta (`/jobs/[id]/postular/descargar`) leen `plantilla`. No cambia la autorización ni el ritmo de descarga.

## Consecuencias
- El PDF por defecto cambia de Helvetica a Times (Clásica) y puede ocupar una página más que antes con un CV largo. La Moderna conserva el cuerpo de 10,5 pt de antes.
- El selector en «Tu CV» llega en R35-03; esta decisión solo expone el parámetro.
- Si el CV tiene caracteres fuera de WinAnsi, siguen el camino de ADR-049 (reemplazo informado).
- Una cuarta plantilla tiene que cumplir el punto 2; los tests de `template.test.ts` lo comprueban para cada plantilla de `CV_TEMPLATE_IDS`.
- Falta verificar a mano la apertura en tres lectores de PDF y el paso por un lector de sistemas de selección gratuito (paso manual del responsable).
