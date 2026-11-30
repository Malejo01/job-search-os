/**
 * Textos de `/equipo` (R35-06), el panel de equipo de solo lectura. Voseo, voz de `docs/MARCA.md`. Nada de nombres,
 * emails, costos ni variables: solo lo que ya es público en el repo (títulos de las tandas de `docs/BACKLOG.md`).
 */
export const EQUIPO_TEXTOS = {
  title: "Equipo",
  menuLink: "Equipo",
  menuHint: "Cobertura, uso y estado de la revisión (solo lectura)",
  intro:
    "Una mirada para el equipo: qué carreras tienen ofertas, cómo se usa la app, cómo va lo que devolvió la revisora y qué cambió. Es solo lectura: acá no se cambia nada.",
  bloques: {
    cobertura: "Cobertura por carrera",
    uso: "Uso por carrera",
    informe: "El informe de la revisora",
    cambios: "Qué cambió",
  },
  cobertura: {
    intro:
      "Cuántas ofertas vigentes hay por carrera y si la carrera está abierta. Para abrir o cerrar una carrera se necesita un admin.",
    abierta: "Carrera abierta",
    cerrada: "Carrera cerrada",
    sinDatos: "No se pudo leer la cobertura ahora. Probá de nuevo en unos minutos.",
  },
  uso: {
    soloAdmins:
      "El uso por carrera lo ven por ahora solo los admins. Si lo necesitás en este panel, hay que pedir que se abra a testers.",
    sinDatos: "No se pudo leer el uso por carrera ahora.",
  },
  informe: {
    intro:
      "Los {total} puntos del informe de revisión, con el estado de cada uno. Filtrá por estado con los enlaces.",
    resumen: "{hechos} hechos, {parciales} parciales y {despues} para después de abrir.",
    filtro: "Estado",
    todos: "Todos",
    cuenta: "{n} de {total} puntos",
    vacio: "Ningún punto tiene este estado.",
    verPantalla: "Ver la pantalla",
    estados: {
      hecho: "Hecho",
      hecho_diferencia: "Hecho, con una diferencia",
      parcial: "Parcial",
      pendiente: "Pendiente",
      despues: "Para después de abrir",
      decision: "Requiere decisión",
    },
  },
  cambios: {
    intro: "Las tandas que ya están integradas, una línea cada una.",
    items: [
      { tanda: "R26", fecha: "24/11", linea: "Revisión de la revisora y pulido para la beta" },
      { tanda: "R27", fecha: "24/11", linea: "Afi, la mascota" },
      { tanda: "R28", fecha: "25/11", linea: "Lista para abrir" },
      { tanda: "R29", fecha: "25/11", linea: "Informe de revisión y Afi v2" },
      { tanda: "R30", fecha: "26/11", linea: "Confianza: sellos, filtros y detalle de la oferta" },
      { tanda: "R31", fecha: "26/11", linea: "Ficha del aviso en español, con citas" },
      { tanda: "R32", fecha: "27/11", linea: "Inventario, alta por carrera y cobertura" },
      { tanda: "R33", fecha: "27/11", linea: "CV: diagnóstico, armado y revisión" },
      { tanda: "R34", fecha: "27/11", linea: "Barrido y cierre: pantallas mínimas y legibles" },
    ],
  },
} as const;
