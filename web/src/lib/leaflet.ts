/**
 * Carga Leaflet solo en el navegador y una sola vez.
 * Leaflet toca `window` al importarse, por eso no se importa arriba.
 */
export type Leaflet = typeof import("leaflet");

let promesa: Promise<Leaflet> | null = null;

export function cargarLeaflet(): Promise<Leaflet> {
  if (!promesa) {
    promesa = import("leaflet").then((modulo) => {
      const conDefault = modulo as unknown as { default?: Leaflet };
      return conDefault.default ?? modulo;
    });
  }
  return promesa;
}
