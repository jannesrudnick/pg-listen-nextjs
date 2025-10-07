import { ensureConnectedAndListening } from "@/lib/pgSubscriber";
import { NextRequest } from "next/server";

// Module-scoped SSE hub: single PG listener, many SSE clients
type ClientSender = (event: unknown) => void;
const hub = {
  clients: new Set<ClientSender>(),
  initialized: false,
};

async function ensureHub() {
  if (hub.initialized) return;
  const subscriber = await ensureConnectedAndListening("row_changes");
  subscriber.notifications.on("row_changes", (payload) => {
    // Broadcast to all active SSE clients
    for (const send of hub.clients) {
      try {
        send(payload);
      } catch { }
    }
  });
  hub.initialized = true;
}

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  await ensureHub();

  let clientSender: ClientSender | undefined;
  const connectionId = Math.random().toString(36).slice(2, 8);
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();

      let nextId = 1;

      const sendEvent = (event: unknown) => {
        try {
          const payload = `id: ${nextId++}\n` +
            `event: message\n` +
            `data: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(payload));
        } catch { }
      };

      console.log('client connected', connectionId);
      clientSender = (payload) => {
        // Payload as passed to subscriber.notify()
        sendEvent(payload);
      };
      hub.clients.add(clientSender);

      // Also cleanup if the client disconnects
      const abortHandler = () => {
        try {
          if (clientSender) {
            hub.clients.delete(clientSender);
            clientSender = undefined;
          }
          try { controller.close(); } catch { }
        } catch { }
      };
      req.signal.addEventListener('abort', abortHandler, { once: true });
    },
    cancel() {
      console.log('client disconnected', connectionId);
      // Ensure removal even if abort didn't fire
      if (clientSender) {
        hub.clients.delete(clientSender);
        clientSender = undefined;
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "Access-Control-Allow-Origin": "*",
    },
  });
}


