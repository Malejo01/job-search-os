# Plan R35 · Pantallas más claras antes de mostrárselas a Ani (30/11)

Mauro recorrió producción después de integrar la cadena R30 a R34 (#572 y #573). Esta tanda cubre lo que pidió cambiar antes de presentarle todo a Ani. Las decisiones son del 30/11. Valen el plan `docs/beta/plan-r30-r34.md`, el glosario y las reglas de `CLAUDE.md`.

## 1. Lo que vio Mauro y qué se decidió

| Pantalla | Qué pasa hoy | Decisión |
|---|---|---|
| Detalle de una oferta (`/jobs/{id}`) | Toda la información está, pero hay que scrollear mucho | **Encabezado fijo y 4 pestañas:** Resumen · Requisitos · Habilidades · Postularme |
| PDF del CV | Funciona, pero se ve como texto plano | **3 plantillas legibles por ATS, sin foto:** Clásica, Moderna y Compacta, iguales en PDF y DOCX, con vista previa para elegir |
| «Tu CV» (`/cv`) | Hay que scrollear mucho | **Editor con vista previa:** en la computadora, secciones a la izquierda y vista previa con el selector de plantilla a la derecha; en el celular, pestañas Editar · Ver · Descargar |
| `/market` | Está bien, pero todo son barras | **Gráficos distintos según el dato,** más claros y con más impacto, sin perder accesibilidad |
| `/admin/cobertura` | Está muy bien, pero Ani no la ve | **Panel de equipo de solo lectura** para testers y admins. El admin sigue siendo solo de Mauro |
| `/recorrido` | A Ani le gustó | **Al día:** marcar lo que Ani ya devolvió con su informe, mostrarle el estado de sus 159 puntos y sumar las tareas nuevas |

## 2. Detalle de una oferta con pestañas

- **Encabezado fijo** (sticky): puesto, empresa, modalidad, el sello chico con número, «Guardar» y «Ir a postularme en {sitio} ↗». En el celular, el botón de salida sigue fijo abajo, como hoy. El encabezado no ocupa más de un cuarto de la pantalla a 390 px: al scrollear, se compacta a una línea.
- **Pestañas:**

| Pestaña | Qué lleva |
|---|---|
| **Resumen** (por defecto) | La oferta en pocas palabras, lo importante para decidir (las 7 filas), cómo encaja (veredicto y hasta 3 cosas que más pesan, con «Esto mismo te pasa en N de tus M ofertas») y qué vas a hacer |
| **Requisitos** | La tabla de requisitos con sus tres estados, las preguntas de un toque, la condición excluyente explicada aparte, «Cómo se calculó» y la valoración |
| **Habilidades** | Las habilidades ligadas al puesto, con el nivel de la persona o «Sin cargar» |
| **Postularme** | Lo de «Preparar mi postulación»: el CV para esta oferta (revisar, adaptar, versiones y descarga), el formulario y los pasos finales |

- **El aviso original** queda como link de texto en el encabezado: «Ver el aviso original».
- **Cada pestaña lleva un número** cuando suma: «Requisitos · 2 sin confirmar», «Habilidades · 3 sin cargar».
- **La pestaña vive en la URL** (`?tab=requisitos`): se puede compartir, el «atrás» del navegador la respeta y la página se arma en el servidor. Sin JavaScript, las pestañas son links y funcionan igual.
- **Accesibilidad:** patrón de pestañas ARIA (`tablist`, `tab`, `tabpanel`, flechas del teclado, foco visible). Los links de las pestañas son reales, no botones que esconden contenido.
- **Animación:** un cambio de panel suave con Framer Motion, en un client component chico. Respeta `prefers-reduced-motion`.
- **Antes de evaluar,** la pestaña Requisitos muestra «Sin evaluar» y el botón «Evaluar esta oferta».

## 3. CV: tres plantillas legibles por ATS

**Reglas para las tres:**
- una columna, texto real y seleccionable, sin tablas ni cuadros de texto, sin imágenes ni íconos con información;
- títulos de sección estándar: Experiencia, Estudios, Habilidades, Idiomas, Certificaciones y Proyectos;
- el orden del texto al extraerlo es el de lectura (lo prueba un test);
- A4, márgenes de 18 a 22 mm, entre 10 y 11 pt de cuerpo y nada de color en el texto del cuerpo;
- **sin foto**.

| Plantilla | Estilo |
|---|---|
| **Clásica** | Serif (Times de las fuentes estándar del PDF), nombre centrado, líneas finas entre secciones. La más sobria |
| **Moderna** | Sans (Helvetica), nombre grande a la izquierda, un color de acento en el nombre, en los títulos de sección y en una línea gruesa. Más aire entre secciones |
| **Compacta** | Sans, nombre y puesto en una línea, el contacto en otra, interlineado más justo. Pensada para entrar en una hoja |

- **El PDF sigue con el serializador propio** (ADR-049), sin dependencia nueva. Se suman las primitivas que faltan (líneas, color de relleno y de trazo, Times, Times-Bold y tamaños por elemento) y una «plantilla» que decide tipografía, espaciado y adornos sobre la misma composición.
- **El DOCX usa la misma plantilla**: fuentes, tamaños, color de acento y líneas.
- **La plantilla elegida se pasa por la URL** (`plantilla=clasica|moderna|compacta`), como el idioma y las demás opciones. Por defecto, Clásica. Sin migración.
- **ADR nuevo (050):** las tres plantillas, qué las hace legibles por ATS y por qué sin foto.

## 4. «Tu CV» como editor con vista previa

- **Arriba, una franja de diagnóstico:** «En camino · 6/10», con «Ver qué falta» que abre el detalle. No ocupa más de dos líneas.
- **Computadora (≥ 1024 px):** dos columnas.
  - A la izquierda, las secciones plegables para editar (Datos y contacto, Resumen, Experiencia, Estudios, Habilidades, Idiomas, Certificaciones y Proyectos, Links), cada una con su estado («Completa», «Falta algo», «Vacía») y una sola abierta por vez.
  - A la derecha, fija al scrollear, la vista previa con el selector de plantilla, el idioma y «Descargar PDF» y «Descargar DOCX».
- **Celular:** pestañas Editar · Ver · Descargar, con la franja del diagnóstico arriba.
- **La vista previa** usa la misma composición que el PDF, así se ve igual que lo que se descarga, y se actualiza al guardar.
- **Lo que ya existe se mantiene:** la puerta «Tengo CV / No tengo CV», el borrador, la pregunta antes de descargar un CV incompleto, «Revisar mi CV para esta oferta» y las versiones por oferta.
- **La puerta se ve de verdad:** el inglés que se carga en el alta no cuenta como «algo cargado» para decidir si se muestra la puerta (decisión pendiente de la R34, resuelta así).

## 5. `/market` con gráficos que se entienden de un vistazo

Cada dato con el gráfico que mejor lo cuenta. Todos en SVG armado en el servidor, sin librerías nuevas:

| Bloque | Gráfico |
|---|---|
| Cuántas ofertas hay | Tres números grandes (hoy, las que podés tomar, para quien empieza), cada uno con su variación en los últimos 14 días y una mini línea de tendencia si hay datos |
| Qué habilidades piden más | Ranking de barras horizontales con el porcentaje escrito y una marca «Ya la tenés» en las que la persona cargó. Las 8 primeras; «Ver todas» abre el resto |
| En qué modalidad | Dona con remoto, híbrido, presencial y sin dato, con la leyenda al lado y el porcentaje |
| Desde dónde | Barra apilada al 100 %: Argentina, la región, todo el mundo y solo otros países |
| Qué sueldos se publican | Rango (mínimo, mediana y máximo) por moneda, solo con 10 casos o más. Si no alcanza, el texto que ya existe |

- **Paleta:** la de la marca, con colores distintos entre categorías que pasan contraste en claro y en oscuro. Nunca el color solo: cada parte lleva su etiqueta.
- **Accesibilidad:** cada gráfico tiene un título, una descripción corta y una tabla con los mismos datos («Ver como tabla»).
- **Animación de entrada** con Framer Motion en un client component chico, una sola vez y respetando `prefers-reduced-motion`.
- Con menos de 10 avisos no hay gráfico, como hoy.

## 6. Panel de equipo de solo lectura

- **Ruta nueva: `/equipo`.** La ven quienes hoy ven `/recorrido`: admins y testers (`canViewRecorrido`). Falla cerrado.
- **Qué muestra:**
  1. **Cobertura por carrera:** lo de `/admin/cobertura`, igual, pero sin ninguna acción. Muestra qué carreras están abiertas, sin el botón para abrirlas.
  2. **Uso agregado por carrera:** lo de `/settings/metricas`, con la regla de «menos de 3».
  3. **El informe de Ani:** cuántos de los 159 puntos están hechos, parciales o para después, con la lista filtrable por estado.
  4. **Qué cambió:** las tandas integradas, con una línea cada una y la fecha.
- **Lo que no muestra nunca:** emails, nombres, costos de modelos, variables, invitaciones, planes ni nada que modifique datos.
- **Componentes compartidos:** el panel de cobertura se reusa con un modo «solo lectura». Un test comprueba que en `/equipo` no hay ningún formulario ni acción de servidor.
- En el menú de testers aparece «Equipo», al lado de «Recorrido».

## 7. `/recorrido` al día

- **Estado por pantalla:** cada pantalla del recorrido muestra si Ani ya devolvió algo sobre ella («Revisada en tu informe del 26/11»), según los IDs del informe que la tocan.
- **Bloque nuevo «Tu informe»:** cuántos puntos quedaron hechos, cuáles con una diferencia (con la línea que explica por qué), cuáles parciales y cuáles para después de abrir. Cada punto tiene un link a la pantalla donde se ve.
- **Tareas nuevas para Ani**, en este orden:
  1. Recorrer el detalle de una oferta con pestañas.
  2. Probar el CV por los dos caminos y elegir una plantilla.
  3. Mirar `/market` y `/equipo`.
  4. Calibrar la evaluación nueva, si la ficha está prendida (`/calibracion`).
  5. Crear las alertas de Computrabajo por carrera, con la guía.
  6. Conseguir las 5 personas del ensayo.
- **Los datos del informe** salen de un archivo generado desde `docs/beta/verificacion-informe-ani.md`, con ID, una línea, estado y ruta. Un script lo regenera y un test comprueba que no se desfasan. Al repo pasan solo los IDs, las líneas y los estados que ya están en ese documento.
- Las pantallas nuevas (detalle con pestañas, editor del CV y `/equipo`) se suman al recorrido.

## 8. Fuera de esta tanda

- Las otras decisiones pendientes de la R34 (filtro arriba de la tabla de requisitos y qué versión del CV se usó al postularse): después del ensayo.
- La foto en el CV y más de tres plantillas.
- El `/market` completo de la ronda 7.
