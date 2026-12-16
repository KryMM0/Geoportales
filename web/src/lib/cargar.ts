import type { Datos } from "./tipos";

async function json<T>(ruta: string): Promise<T> {
  // Ruta relativa: funciona igual en la raiz que en un subdirectorio (GitHub Pages).
  const respuesta = await fetch(`datos/${ruta}`);
  if (!respuesta.ok) {
    throw new Error(`No se pudo leer ${ruta} (${respuesta.status})`);
  }
  return respuesta.json() as Promise<T>;
}

export async function cargarDatos(): Promise<Datos> {
  const [meta, territorios, resultados, organizaciones, provincias, cantones] =
    await Promise.all([
      json<Datos["meta"]>("meta.json"),
      json<Datos["territorios"]>("territorios.json"),
      json<Datos["resultados"]>("resultados.json"),
      json<Datos["organizaciones"]>("organizaciones.json"),
      json<Datos["provincias"]>("provincias.geojson"),
      json<Datos["cantones"]>("cantones.geojson"),
    ]);

  return {
    meta,
    territorios,
    resultados,
    organizaciones,
    provincias,
    cantones,
  };
}
