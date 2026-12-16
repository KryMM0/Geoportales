import "server-only";
import { createHash } from "node:crypto";
import { ESTADOS, type Estado, MOTIVOS, type Motivo } from "./impugnaciones";
import { llamar } from "./servidor";
import type { Dignidad } from "./tipos";

// El único secreto es TELEGRAM_BOT_TOKEN. De él se derivan, por separado, la clave que
// Telegram manda al webhook y la que piden las funciones de la base.

const SITIO = "https://geoportal-elecciones-2026-one.vercel.app";

function token(): string {
  const valor = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
  if (!valor) throw new Error("Falta TELEGRAM_BOT_TOKEN en el entorno.");
  return valor;
}

const derivar = (uso: string) =>
  createHash("sha256").update(`${uso}:${token()}`).digest("hex");

export const claveWebhook = () => derivar("webhook");
const claveBase = () => derivar("base");

export const suscribir = (chatId: number, activo: boolean) =>
  llamar<boolean>("telegram_suscribir", {
    p_clave: claveBase(),
    p_chat_id: chatId,
    p_activo: activo,
  });

type Envio = {
  id: number;
  chat_id: number;
  estado: Estado;
  es_nueva: boolean;
  numero: number;
  dignidad: Dignidad;
  territorio: string;
  provincia: string | null;
  candidato: string | null;
  motivo: Motivo;
  resolucion: string | null;
};

/** Solo datos públicos. Sin la descripción, que es texto libre de cualquiera. */
function redactar(e: Envio): string {
  const lugar =
    e.provincia && e.provincia !== e.territorio
      ? `${e.territorio}, ${e.provincia}`
      : e.territorio;
  const lineas = [
    e.es_nueva
      ? `Nueva impugnación n.º ${e.numero}`
      : `Impugnación n.º ${e.numero}: ${ESTADOS[e.estado]}`,
    "",
    `${e.dignidad === "ALCALDE" ? "Alcaldía" : "Prefectura"}: ${lugar}`,
    `Se impugna: ${e.candidato ?? "todo el resultado"}`,
    `Motivo: ${MOTIVOS[e.motivo]}`,
  ];
  if (!e.es_nueva && e.resolucion) lineas.push(`Resolución: ${e.resolucion}`);
  lineas.push("", SITIO);
  return lineas.join("\n");
}

const pausa = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

/** Envía un mensaje. "baja": la persona bloqueó el bot o el chat ya no existe. */
async function enviar(chatId: number, text: string): Promise<"ok" | "baja" | "error"> {
  const base = process.env.TELEGRAM_API ?? "https://api.telegram.org";
  for (let intento = 0; intento < 2; intento++) {
    const respuesta = await fetch(`${base}/bot${token()}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        link_preview_options: { is_disabled: true },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (respuesta.ok) return "ok";
    const detalle = await respuesta.json().catch(() => ({}));
    if (respuesta.status === 429 && intento === 0) {
      await pausa(Math.min(detalle.parameters?.retry_after ?? 1, 10) * 1000);
      continue;
    }
    console.error("Telegram respondió", respuesta.status, detalle.description);
    const inexistente = respuesta.status === 400 && /chat not found/i.test(detalle.description);
    return respuesta.status === 403 || inexistente ? "baja" : "error";
  }
  return "error";
}

/** Envía lo pendiente. Lo que falle se reintenta con el siguiente aviso. */
export async function enviarPendientes(): Promise<void> {
  const limite = Date.now() + 45_000;
  while (Date.now() < limite) {
    const envios = await llamar<Envio[]>("telegram_tomar", { p_clave: claveBase() });
    if (envios.length === 0) return;
    for (const envio of envios) {
      if (Date.now() > limite) return;
      const resultado = await enviar(envio.chat_id, redactar(envio)).catch(() => "error");
      // se confirma uno por uno: si algo se corta, no se repite lo ya enviado
      if (resultado === "ok") {
        await llamar("telegram_confirmar", { p_clave: claveBase(), p_ids: [envio.id] });
      } else if (resultado === "baja") {
        await suscribir(envio.chat_id, false);
      }
      await pausa(40); // Telegram admite unos 30 mensajes por segundo
    }
  }
}
