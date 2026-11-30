/**
 * Textos de los gráficos de `/market` (R35-04). Voseo, voz de `docs/MARCA.md`. La lógica (`market-charts` en el
 * pipeline) devuelve niveles y números; acá están las palabras. Los títulos, las acciones y la fuente de cada
 * bloque siguen en `MERCADO_TEXTOS` (`textos-rediseno.ts`).
 */
export const GRAFICOS_TEXTOS = {
  verTabla: "Ver como tabla",
  tabla: {
    region: "Tabla de datos",
    categoria: "Categoría",
    ofertas: "Ofertas",
    porcentaje: "Porcentaje",
    habilidad: "Habilidad",
    tenesCargada: "La tenés cargada",
    si: "Sí",
    no: "No",
    cifra: "Dato",
    cantidad: "Cantidad",
    variacion: "Cambio en 14 días",
    moneda: "Moneda",
    desde: "Desde",
    mediana: "Mediana",
    hasta: "Hasta",
    casos: "Avisos con sueldo",
  },
  cifras: {
    descripcion:
      "Tres números: las ofertas vigentes, las que podés tomar desde tu país y las que son para quien empieza.",
    svgTitulo: "Cifras de ofertas",
    hoy: "ofertas vigentes",
    tomables: "las podés tomar desde tu país",
    paraEmpezar: "son para quien empieza",
    sube: "{n} más que hace 14 días",
    baja: "{n} menos que hace 14 días",
    igual: "Igual que hace 14 días",
    tendenciaTitulo: "Tendencia de los últimos 14 días",
    tendenciaDesc: "Mini línea con cómo cambió esta cifra en los últimos 14 días.",
  },
  ranking: {
    descripcion:
      "Las habilidades que más piden los avisos vigentes, con el porcentaje de avisos que la piden. Las que ya cargaste llevan la marca «Ya la tenés».",
    svgTitulo: "Habilidades más pedidas",
    verTodas: "Ver todas ({n} más)",
    barraDesc: "{pct} % de los avisos",
  },
  modalidad: {
    titulo: "Modalidad de las ofertas",
    descripcion:
      "Dona con el reparto de las ofertas vigentes entre remoto, híbrido, presencial y sin dato de modalidad.",
    leyendaFila: "{etiqueta}: {pct} % ({n})",
  },
  origen: {
    titulo: "Desde dónde se puede postular",
    descripcion:
      "Barra al 100 % con las ofertas que podés tomar desde tu país, las que no dicen desde dónde y las que piden otros países.",
    leyendaFila: "{etiqueta}: {pct} % ({n})",
  },
  sueldos: {
    descripcion:
      "Por moneda, el rango en el que está la mitad de los avisos que publican sueldo, con la mediana marcada. Es por mes y sin convertir.",
    svgTitulo: "Rango de sueldos por mes",
    rango: "{moneda} · {n} avisos con sueldo",
    desde: "desde {monto}",
    hasta: "hasta {monto}",
    mediana: "mediana {monto}",
  },
} as const;
