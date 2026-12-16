const numero = new Intl.NumberFormat("es-EC");

export function fmtNumero(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return numero.format(n);
}

export function fmtPorcentaje(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return `${n.toLocaleString("es-EC", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}\u00a0%`;
}

export function fmtPuntos(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return `${n.toLocaleString("es-EC", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}\u00a0pp`;
}

/** Minusculas y sin tildes, para buscar. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Margen del primero sobre el segundo, en puntos porcentuales. */
export function margenDe(t: {
  PORC_1: number | null;
  PORC_2: number | null;
}): number | null {
  return t.PORC_1 != null && t.PORC_2 != null ? t.PORC_1 - t.PORC_2 : null;
}

/** Porcentaje de actas pendientes de computar al corte del CNE. */
export function actasPendientes(t: {
  ACTAS_VALIDAS: number | null;
  ACTAS_NOVEDAD: number | null;
  ACTAS_PENDIENTES: number | null;
}): number {
  const total =
    (t.ACTAS_VALIDAS ?? 0) + (t.ACTAS_NOVEDAD ?? 0) + (t.ACTAS_PENDIENTES ?? 0);
  return total ? (100 * (t.ACTAS_PENDIENTES ?? 0)) / total : 0;
}

/** Desde este porcentaje se avisa que el resultado esta incompleto. */
export const UMBRAL_PENDIENTES = 20;

/** Descarga filas como CSV con BOM y punto y coma (Excel en español). */
export function descargarCsv(nombre: string, filas: (string | number)[][]) {
  const celda = (v: string | number) => {
    const texto =
      typeof v === "number"
        ? v.toLocaleString("es-EC", { useGrouping: false, maximumFractionDigits: 2 })
        : v;
    return `"${texto.replace(/"/g, '""')}"`;
  };
  const contenido = filas.map((f) => f.map(celda).join(";")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + contenido], { type: "text/csv;charset=utf-8" })
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}
