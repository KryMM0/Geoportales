// Colores estables: la misma organizacion tiene el mismo color en todo el tablero.

const PALETA = [
  "#1d4ed8", "#dc2626", "#059669", "#d97706", "#7c3aed",
  "#0891b2", "#be123c", "#4d7c0f", "#9333ea", "#b45309",
  "#0f766e", "#c2410c", "#4338ca", "#a21caf", "#15803d",
  "#b91c1c", "#0369a1", "#854d0e", "#6d28d9", "#047857",
];

const SIN_DATO = "#d6d3d1";

export function colorOrganizacion(nombre: string): string {
  let h = 0;
  for (let i = 0; i < nombre.length; i++) {
    h = (h * 31 + nombre.charCodeAt(i)) | 0;
  }
  return PALETA[Math.abs(h) % PALETA.length];
}

export { SIN_DATO };

// --------------------------------------------------------------- escalas

type Rgb = [number, number, number];

function hexARgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mezclar(a: Rgb, b: Rgb, t: number): string {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function escala(inicio: string, fin: string, valor: number, min: number, max: number) {
  const t = Math.max(0, Math.min(1, (valor - min) / (max - min)));
  return mezclar(hexARgb(inicio), hexARgb(fin), t);
}

/** Diferencia en puntos porcentuales con el segundo (0 a 40+). */
export function colorPorMargen(margen: number | null | undefined): string {
  if (margen == null || Number.isNaN(margen)) return SIN_DATO;
  return escala("#ecfdf5", "#047857", margen, 0, 40);
}

/** Participacion en porcentaje (50 a 90). */
export function colorPorParticipacion(p: number | null | undefined): string {
  if (p == null || Number.isNaN(p)) return SIN_DATO;
  return escala("#eff6ff", "#1e40af", p, 50, 90);
}
