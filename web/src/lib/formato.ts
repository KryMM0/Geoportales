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
  })} %`;
}

export function fmtPuntos(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return `${n.toLocaleString("es-EC", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} pp`;
}

/** Minusculas y sin tildes, para buscar. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
