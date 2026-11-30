# Pasos manuales de la R35

Lo que tiene que hacer el responsable del proyecto. Ningún agente toca Neon, Vercel ni Resend, ni mergea. Informe de la tanda: `docs/beta/informe-r35.md`. Sin migraciones, sin variables nuevas, sin dependencias nuevas y USD 0 en modelos.

## 1. Integrar la rama de cierre (carril rojo)

La cadena es `ronda/r35-02-plantillas` → `r35-04-mercado` → `r35-01-detalle` → `r35-03-cv-editor` → `r35-06-equipo` → `r35-05-postularme` → `r35-07-recorrido` → `r35-08-calidad` → `r35-cierre`, sobre `origin/ronda/r35-base`. Se revisa entera: las puertas pasan sobre el último commit.

Toca archivos del carril rojo, así que el PR lo revisa y mergea el responsable. Lista (comprobala contra `gh pr diff <n> --name-only` y `.github/carril-rojo.txt`):

- **Rutas de descarga del CV** (solo leen el parámetro `plantilla` y lo pasan; la autorización y el ritmo no cambian): `apps/web/app/api/cv/pdf/route.ts`, `apps/web/app/api/cv/docx/route.ts` y `apps/web/app/(app)/jobs/[id]/postular/descargar/route.ts`.
- **Acceso a `/equipo`** (una línea cada uno): `apps/web/lib/route-access.ts` (`/equipo` en las rutas privadas) y `apps/web/lib/admin-routes.ts` (`(app)/equipo/page.tsx` en `MEMBER_FILES`).
- **Recorrido:** `apps/web/app/(app)/recorrido/page.tsx` (lee `?estado=` y monta los bloques nuevos; el control de acceso no cambia).

## 2. Mirar las pantallas antes de mostrárselas a la revisora

Con la app desplegada y una cuenta de tester:

1. **Detalle de una oferta** (`/jobs/{id}`): las cuatro pestañas, entrar directo con `?tab=requisitos`, el encabezado que se compacta al scrollear y, en el celular, la barra de salida fija abajo.
2. **«Tu CV»** (`/cv`): en la computadora, secciones a la izquierda y vista previa a la derecha; en el celular, Editar · Ver · Descargar. Cambiar de plantilla y descargar.
3. **`/market`**: los gráficos, «Ver como tabla» y el modo oscuro.
4. **`/equipo`**: entra una cuenta de tester; una cuenta común recibe un 404.
5. **`/recorrido`**: el bloque «Tu informe» con su filtro y las seis tareas nuevas.

Las capturas de antes y después, a 390 y 1280 px y en claro y oscuro, están en la carpeta privada de capturas de la tanda (no se versiona).

## 3. Las tres plantillas del CV en lectores reales

1. Descargar las tres plantillas en PDF (`/cv`, selector de plantilla) y abrirlas en tres lectores (navegador, visor de escritorio y celular): fuente, líneas, color del nombre y links que se pueden tocar.
2. Pasar las tres por un lector gratuito de sistemas de selección y comprobar que el texto sale en orden (nombre, contacto, secciones) y sin caracteres rotos.
3. Imprimir la Compacta con el CV más largo que haya: entra en una hoja, o la segunda no corta una viñeta.
4. Abrir los tres DOCX en Word o LibreOffice: fuente, línea bajo el encabezado (Moderna) o bajo los títulos (Clásica y Compacta) y los links.

**Cambio visible:** el PDF y el DOCX por defecto pasan a la Clásica (Times). Un CV largo puede ocupar una página más que antes.

## 4. Decisiones que quedan para vos

1. **Uso por carrera en `/equipo` para testers.** La función de la base que lo calcula exige ser admin, así que hoy un tester ve «lo ven por ahora solo los admins». Abrirlo pide una función nueva con los mismos agregados enmascarados: migración 0094 con la RLS 0078 (no escrita). Opciones: (1) dejarlo así (elegido); (2) pedir la migración en otra tanda.
2. **«Desde dónde» en `/market`.** El dato trae tres categorías (las que podés tomar, las que no dicen y otros países), no las cuatro del plan (Argentina, la región, todo el mundo y solo otros países). Para las cuatro hay que clasificar por alcance en el pipeline del mercado: otra tanda.
3. **Sueldos en `/market`.** El gráfico muestra la mitad central de los avisos (del cuartil bajo al alto, con la mediana), no el mínimo y el máximo: es lo que calcula hoy el pipeline.
4. **La puerta de «Tu CV».** Sin migración no se distingue de dónde vino el inglés: un CV con solo el inglés cuenta como vacío y muestra la puerta, también si el inglés se cargó a mano.

## 5. Para después

- `/api/cv/docx` sin límite de ritmo (el PDF lo tiene). Ya era así antes de esta tanda.
- En «Tu CV», con una ventana de menos de 200 px (390 px con el zoom al 200 %), dos botones de la R33 pasan el ancho por 5 a 13 px.
- La variación a 14 días de las cifras de `/market` y «Ver todas» del ranking están listas en el código, pero no se ven: falta guardar el historial de las cifras y que el pipeline pase más de 8 habilidades.
