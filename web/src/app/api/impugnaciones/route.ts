import datosResultados from "../../../../public/datos/resultados.json";
import datosTerritorios from "../../../../public/datos/territorios.json";
import { LIMITES, MOTIVOS } from "@/lib/impugnaciones";
import { ErrorBase, leerImpugnaciones, registrarImpugnacion } from "@/lib/servidor";
import type { Datos } from "@/lib/tipos";

const resultados = datosResultados as unknown as Datos["resultados"];
const territorios = datosTerritorios as unknown as Datos["territorios"];

const error = (mensaje: string, status: number) =>
  Response.json({ error: mensaje }, { status });

function fallo(e: unknown) {
  if (e instanceof ErrorBase) return error(e.message, e.estado);
  console.error(e);
  return error("Error inesperado.", 500);
}

export async function GET() {
  try {
    return Response.json(await leerImpugnaciones(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return fallo(e);
  }
}

export async function POST(peticion: Request) {
  // solo desde el propio sitio
  const origen = peticion.headers.get("origin");
  if (!origen || URL.parse(origen)?.host !== peticion.headers.get("host")) {
    return error("Origen no permitido.", 403);
  }

  const crudo = await peticion.text();
  if (crudo.length > 10_000) return error("El formulario es demasiado grande.", 413);
  let d: Record<string, unknown>;
  try {
    d = JSON.parse(crudo);
    if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error();
  } catch {
    return error("El formulario llegó mal formado.", 400);
  }
  const texto = (campo: string) => {
    const v = d[campo];
    return typeof v === "string" ? v.trim() : "";
  };

  const { dignidad } = d;
  if (dignidad !== "ALCALDE" && dignidad !== "PREFECTO") {
    return error("Elige alcalde o prefecto.", 400);
  }

  // nombres y votos se toman de los datos del CNE, no de lo que envía el navegador
  const id = texto("territorio_id");
  const nivel = territorios[dignidad === "ALCALDE" ? "CANTON" : "PROVINCIA"];
  const territorio = Object.hasOwn(nivel, id) ? nivel[id] : undefined;
  if (!territorio) return error("Elige un territorio de la lista.", 400);

  const candidato =
    d.puesto == null
      ? null
      : resultados[dignidad].find((r) => r.ID === id && r.PUESTO === d.puesto);
  if (candidato === undefined) return error("Elige un candidato de la lista.", 400);

  const motivo = texto("motivo");
  if (!Object.hasOwn(MOTIVOS, motivo)) return error("Elige un motivo.", 400);

  const votos = d.votos_reclamados ?? null;
  if (votos !== null) {
    if (!Number.isInteger(votos) || (votos as number) < 0 || (votos as number) > LIMITES.votosMax) {
      return error("Los votos deben ser un número entero.", 400);
    }
    if (!candidato) return error("Para indicar votos, elige un candidato.", 400);
  }

  const descripcion = texto("descripcion");
  if (
    descripcion.length < LIMITES.descripcionMin ||
    descripcion.length > LIMITES.descripcionMax
  ) {
    return error(
      `La descripción debe tener entre ${LIMITES.descripcionMin} y ${LIMITES.descripcionMax} caracteres.`,
      400
    );
  }

  const presentadoPor = texto("presentado_por");
  if (presentadoPor.length < LIMITES.nombreMin || presentadoPor.length > LIMITES.nombreMax) {
    return error("Escribe quién presenta la impugnación.", 400);
  }

  const acta = texto("acta");
  if (acta.length > LIMITES.actaMax) return error("El número de acta es demasiado largo.", 400);

  const enlace = texto("evidencia_url");
  if (
    enlace &&
    (enlace.length > LIMITES.enlaceMax ||
      /\s/.test(enlace) ||
      !enlace.startsWith("https://") ||
      !URL.canParse(enlace))
  ) {
    return error("El enlace de evidencia debe empezar con https://.", 400);
  }

  try {
    const nuevo = await registrarImpugnacion({
      p_dignidad: dignidad,
      p_territorio_id: id,
      p_territorio: territorio.TERRITORIO,
      p_provincia: territorio.PROVINCIA,
      p_candidato: candidato?.CANDIDATO ?? null,
      p_organizacion: candidato?.ORG ?? null,
      p_motivo: motivo,
      p_acta: acta || null,
      p_votos_publicados: candidato?.VOTOS ?? null,
      p_votos_reclamados: votos as number | null,
      p_descripcion: descripcion,
      p_evidencia_url: enlace || null,
      p_presentado_por: presentadoPor,
    });
    return Response.json({ id: nuevo }, { status: 201 });
  } catch (e) {
    return fallo(e);
  }
}
