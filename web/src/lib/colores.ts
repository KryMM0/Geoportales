// Color fijo por organizacion: la misma tiene el mismo color en todo el tablero.
// Mas de 100 organizaciones ganan algun territorio y no hay tantos colores
// distinguibles: solo las cinco con mas victorias tienen color propio y las
// demas comparten un gris. Para ver una en concreto se resalta en el mapa.

const PRINCIPALES: Record<string, { corto: string; color: string }> = {
  "MOVIMIENTO ACCION DEMOCRATICA NACIONAL, ADN": { corto: "ADN", color: "#4a3aa7" },
  "MOVIMIENTO DE UNIDAD PLURINACIONAL PACHAKUTIK": { corto: "Pachakutik", color: "#e34948" },
  "PARTIDO AVANZA": { corto: "Avanza", color: "#2a78d6" },
  "MOVIMIENTO CENTRO DEMOCRÁTICO": { corto: "Centro Democrático", color: "#1baf7a" },
  "PARTIDO SOCIAL CRISTIANO": { corto: "Social Cristiano", color: "#eda100" },
};

export const SIN_DATO = "#f5f5f4";
export const OTRAS = "#a8a29e";
/** Territorios que no son de la organizacion resaltada. */
export const ATENUADO = "#e7e5e4";
/** Resaltado de una organizacion sin color propio. */
const RESALTE = "#be185d";

export function esPrincipal(nombre: string): boolean {
  return nombre in PRINCIPALES;
}

export function colorOrganizacion(nombre: string): string {
  return PRINCIPALES[nombre]?.color ?? OTRAS;
}

export function colorResaltado(nombre: string): string {
  return PRINCIPALES[nombre]?.color ?? RESALTE;
}

export function nombreCorto(nombre: string): string {
  return PRINCIPALES[nombre]?.corto ?? nombre;
}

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
