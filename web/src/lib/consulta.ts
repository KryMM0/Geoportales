import datosResultados from "../../public/datos/resultados.json";
import datosTerritorios from "../../public/datos/territorios.json";
import { nombreCorto } from "./colores";
import {
  actasPendientes,
  fmtNumero,
  fmtPorcentaje,
  fmtPuntos,
  margenDe,
  normalizar,
  UMBRAL_PENDIENTES,
} from "./formato";
import type { Datos, Territorio } from "./tipos";

// Consulta de resultados de prefectos en el chat del bot. Usa los mismos archivos que
// el geoportal; no toca la base.

const resultados = (datosResultados as unknown as Datos["resultados"]).PREFECTO;
const provincias = Object.values(
  (datosTerritorios as unknown as Datos["territorios"]).PROVINCIA
).sort((a, b) => a.TERRITORIO.localeCompare(b.TERRITORIO, "es"));

export const BOTON_PREFECTOS = "Resultados de prefectos";

/** Nombres que la gente escribe y que el CNE abrevia. */
const ALIAS: Record<string, string> = {
  "santo domingo": "sto dgo tsachilas",
  "santo domingo de los tsachilas": "sto dgo tsachilas",
};

export const tecladoInicio = {
  keyboard: [[{ text: BOTON_PREFECTOS }]],
  resize_keyboard: true,
};

export const tecladoProvincias = {
  keyboard: provincias.reduce<{ text: string }[][]>((filas, p, i) => {
    if (i % 2 === 0) filas.push([]);
    filas[filas.length - 1].push({ text: p.TERRITORIO });
    return filas;
  }, []),
  resize_keyboard: true,
  one_time_keyboard: true,
  input_field_placeholder: "Elige una provincia",
};

/** Provincia por nombre, sin importar tildes ni mayúsculas. Acepta el comienzo. */
export function buscarProvincia(texto: string): Territorio | undefined {
  const escrito = normalizar(texto);
  const nombre = ALIAS[escrito] ?? escrito;
  const exacta = provincias.find((p) => normalizar(p.TERRITORIO) === nombre);
  if (exacta || nombre.length < 3) return exacta;
  const parecidas = provincias.filter((p) => normalizar(p.TERRITORIO).startsWith(nombre));
  return parecidas.length === 1 ? parecidas[0] : undefined;
}

export const esGalapagos = (texto: string) => normalizar(texto) === "galapagos";

export function redactarProvincia(p: Territorio): string {
  const lineas = [`Prefectura de ${p.TERRITORIO}`];
  const pendientes = actasPendientes(p);
  if (pendientes >= UMBRAL_PENDIENTES) {
    lineas.push(
      "",
      `Resultado incompleto: falta el ${fmtPorcentaje(pendientes)} de las actas. ` +
        "El ganador puede cambiar."
    );
  }
  lineas.push("");
  const candidatos = resultados
    .filter((r) => r.ID === p.ID)
    .sort((a, b) => a.PUESTO - b.PUESTO);
  for (const c of candidatos) {
    lineas.push(
      `${c.PUESTO}. ${c.CANDIDATO}`,
      `${nombreCorto(c.ORG)}`,
      `${fmtNumero(c.VOTOS)} votos · ${fmtPorcentaje(c.PORCENTAJE)}`,
      ""
    );
  }
  lineas.push(
    `Ventaja del primero: ${fmtPuntos(margenDe(p))}`,
    `Participación: ${fmtPorcentaje(p.PARTICIPACION)}`,
    `Votos válidos: ${fmtNumero(p.VOTOS_VALIDOS)}`,
    "",
    `CNE, resultados preliminares. Corte: ${p.CORTE_CNE ?? "sin dato"}.`
  );
  return lineas.join("\n");
}
