/**
 * Textos de «Tu CV» como editor con vista previa (R35-03). Voseo, voz de `docs/MARCA.md`. Los códigos de estado
 * y de sección vienen de `packages/pipeline/src/cv-screen.ts`; acá solo se traducen.
 */
import type { CvEditorSectionId, CvSectionStatus } from "@job-search-os/pipeline";

export const CV_EDITOR_TEXTOS = {
  franja: {
    etiqueta: "Cómo viene tu CV",
    /** «{palabra} · {n}/10» lo arma la pantalla con la palabra del nivel. */
    sinPuntaje: "Todavía no hay datos para medirlo",
    verQueFalta: "Ver qué falta",
    ocultar: "Ocultar el detalle",
    detalleTitulo: "Lo que mide cada punto",
    completoLink: "Ver el diagnóstico completo",
    nadaQueFalte: "No hay nada para reforzar por ahora.",
  },
  secciones: {
    titulo: "Secciones de tu CV",
    ayuda: "Abrí una sección para ver lo que cargaste y editarla. Se abre una por vez.",
    nombres: {
      contact: "Datos y contacto",
      summary: "Resumen",
      experience: "Experiencia",
      education: "Estudios",
      skills: "Habilidades",
      languages: "Idiomas",
      extras: "Certificaciones y proyectos",
      links: "Links",
    } satisfies Record<CvEditorSectionId, string>,
    estados: {
      complete: "Completa",
      partial: "Falta algo",
      empty: "Vacía",
    } satisfies Record<CvSectionStatus, string>,
    vacio: {
      contact: "Todavía no hay datos de contacto.",
      summary: "Todavía no hay un resumen.",
      experience: "Todavía no cargaste experiencia.",
      education: "Todavía no cargaste estudios.",
      skills: "Todavía no marcaste habilidades.",
      languages: "Todavía no cargaste idiomas.",
      extras: "Es opcional: certificaciones y proyectos suman si los tenés.",
      links: "Es opcional: LinkedIn, GitHub o tu portfolio.",
    } satisfies Record<CvEditorSectionId, string>,
    editar: {
      contact: "Editar mis datos",
      summary: "Escribir mi resumen",
      experience: "Editar mi experiencia",
      education: "Editar mis estudios",
      skills: "Editar mis habilidades",
      languages: "Editar mis idiomas",
      extras: "Sumar certificaciones o proyectos",
    } satisfies Record<Exclude<CvEditorSectionId, "links">, string>,
    sinVinetas: "Falta contar qué hiciste en este puesto.",
  },
  vista: {
    titulo: "Vista previa",
    ayuda: "Se ve como el archivo que vas a descargar y se actualiza cuando guardás.",
    plantilla: "Plantilla",
    plantillas: {
      clasica: {
        nombre: "Clásica",
        texto: "Sobria, con tipografía con serif y líneas finas.",
      },
      moderna: {
        nombre: "Moderna",
        texto: "Limpia, con un toque de color en el nombre y los títulos.",
      },
      compacta: {
        nombre: "Compacta",
        texto: "Más texto por hoja: ideal para un CV largo.",
      },
    },
    legible:
      "Las tres son de una columna, con texto real y títulos estándar: se leen bien en los sistemas de selección. Ninguna lleva foto.",
    descargarTitulo: "Descargar",
    plantillaElegida: "Plantilla elegida",
    cambiar: "Cambiar la plantilla",
  },
  tabs: {
    etiqueta: "Vistas de Tu CV",
    editar: "Editar",
    ver: "Ver",
    descargar: "Descargar",
  },
} as const;
