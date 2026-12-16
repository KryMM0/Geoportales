import { timingSafeEqual } from "node:crypto";
import { claveWebhook, suscribir } from "@/lib/telegram";

type Actualizacion = {
  message?: { text?: string; chat: { id: number; type: string } };
  my_chat_member?: {
    chat: { id: number; type: string };
    new_chat_member: { status: string };
  };
};

function autorizado(peticion: Request): boolean {
  const recibida = Buffer.from(
    peticion.headers.get("x-telegram-bot-api-secret-token") ?? ""
  );
  const esperada = Buffer.from(claveWebhook());
  return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
}

// Recibe lo que las personas escriben al bot. Se contesta en la misma respuesta.
export async function POST(peticion: Request) {
  try {
    if (!autorizado(peticion)) return new Response(null, { status: 401 });
    const { message, my_chat_member: cambio } = (await peticion.json()) as Actualizacion;

    if (cambio?.chat.type === "private" && cambio.new_chat_member.status === "kicked") {
      await suscribir(cambio.chat.id, false);
    }
    if (message?.chat.type !== "private") return new Response(null, { status: 200 });

    const orden = message.text?.trim().split(/[\s@]/)[0].toLowerCase();
    let text = "Envía /start para recibir los avisos o /stop para dejar de recibirlos.";
    if (orden === "/start") {
      await suscribir(message.chat.id, true);
      text =
        "Listo. Te avisaré cuando se registre una impugnación en el geoportal y cuando " +
        "cambie su estado.\n\nGuardo solo el identificador de este chat para escribirte. " +
        "Para dejar de recibir avisos, envía /stop.";
    } else if (orden === "/stop") {
      await suscribir(message.chat.id, false);
      text = "Ya no recibirás avisos. Para volver a activarlos, envía /start.";
    }
    return Response.json({ method: "sendMessage", chat_id: message.chat.id, text });
  } catch (e) {
    // con un error, Telegram vuelve a intentarlo
    console.error("Webhook de Telegram:", e);
    return new Response(null, { status: 500 });
  }
}
