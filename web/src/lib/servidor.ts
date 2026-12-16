import "server-only";
import type { Impugnacion } from "./impugnaciones";

// Único archivo que conoce la base. Las claves salen del entorno (en local,
// web/.env.local; publicado, Vercel) y no llevan el prefijo NEXT_PUBLIC_, así que nunca llegan al navegador.

const COLUMNAS =
  "id,dignidad,territorio_id,territorio,provincia,candidato,organizacion,motivo," +
  "acta,votos_publicados,votos_reclamados,descripcion,evidencia_url,estado," +
  "resolucion,creado_en";

const NO_DISPONIBLE =
  "El registro de impugnaciones no está disponible en este momento. Intenta más tarde.";

export class ErrorBase extends Error {
  constructor(
    mensaje: string,
    readonly estado: number
  ) {
    super(mensaje);
  }
}

async function pedir(ruta: string, opciones: RequestInit = {}): Promise<unknown> {
  // se acepta la dirección con o sin /rest/v1/, como la copia el panel de Supabase
  const url = (process.env.SUPABASE_URL ?? "").trim().replace(/\/(rest\/v1\/?)?$/, "");
  const clave = (process.env.SUPABASE_PUBLISHABLE_KEY ?? "").trim();
  if (!url || !clave) {
    console.error("Faltan SUPABASE_URL o SUPABASE_PUBLISHABLE_KEY en el entorno.");
    throw new ErrorBase(NO_DISPONIBLE, 503);
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${url}/rest/v1/${ruta}`, {
      ...opciones,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
      headers: { apikey: clave, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Supabase no responde:", e);
    throw new ErrorBase(NO_DISPONIBLE, 502);
  }

  if (!respuesta.ok) {
    const detalle = await respuesta.text();
    console.error("Supabase respondió", respuesta.status, detalle.slice(0, 500));
    if (respuesta.status === 429) {
      throw new ErrorBase("Hay demasiados registros en esta hora. Intenta más tarde.", 429);
    }
    throw new ErrorBase(NO_DISPONIBLE, 502);
  }
  return respuesta.json();
}

export async function leerImpugnaciones(): Promise<Impugnacion[]> {
  return (await pedir(
    `impugnaciones?select=${COLUMNAS}&order=creado_en.desc,id.desc&limit=500`
  )) as Impugnacion[];
}

/** Ejecuta una función de la base. */
export async function llamar<T>(
  funcion: string,
  datos: Record<string, unknown>
): Promise<T> {
  return (await pedir(`rpc/${funcion}`, {
    method: "POST",
    body: JSON.stringify(datos),
  })) as T;
}

export function registrarImpugnacion(
  datos: Record<string, string | number | null>
): Promise<number> {
  return llamar("registrar_impugnacion", datos);
}
