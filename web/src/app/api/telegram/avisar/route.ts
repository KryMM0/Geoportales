import { after } from "next/server";
import { enviarPendientes } from "@/lib/telegram";

export const maxDuration = 60;

// Lo llama la base cuando hay avisos. No recibe datos ni devuelve nada: solo envía lo
// que ya esté pendiente, así que no importa quién lo llame.
export async function POST() {
  after(() => enviarPendientes().catch((e) => console.error("Avisos de Telegram:", e)));
  return new Response(null, { status: 202 });
}
