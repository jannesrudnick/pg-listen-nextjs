import { getSubscriber } from "@/lib/pgSubscriber";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  // Validate the sessionId and channel
  const sessionId = req.nextUrl.searchParams.get('sessionId');
  if (!sessionId) {
    return new Response('sessionId is required', { status: 400 });
  }

  const channel = req.nextUrl.searchParams.get('channel');
  if (!channel) {
    return new Response('channel is required', { status: 400 });
  }

  // Get the subscriber singleton
  const subscriber = await getSubscriber();
  await subscriber.listenTo(channel);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      console.log('client connected', sessionId, channel);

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
      
      const handleNotification = (payload: unknown) => {
        sendEvent(payload);
      };

      // Listen to the channel for notifications
      subscriber.notifications.on(channel, handleNotification);

      // Handle the abort signal
      req.signal.addEventListener('abort', () => {
        console.log('client aborted', sessionId, channel);
        subscriber.notifications.removeListener(channel, handleNotification);
        controller.close(); 
      }, { once: true });
    },
  });

  // Return the stream to the client
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

