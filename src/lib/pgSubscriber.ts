import createSubscriber, { Subscriber } from "pg-listen";
import { ensure } from "./utils";

type PgListenConfig = {
  host?: string;
  port?: number;
  database?: string;
  user?: string;
  password?: string;
  ssl?: boolean | object;
};

declare global {
  // eslint-disable-next-line no-var
  var __pg_listen_subscriber__: Subscriber | undefined;
}

function getConfig(): PgListenConfig {
  return {
    host: ensure(process.env.DB_HOST),
    port: parseInt(ensure(process.env.DB_PORT)),
    database: ensure(process.env.DB_NAME),
    user: ensure(process.env.DB_USER),
    password: ensure(process.env.DB_PASSWORD),
  };
}

export function getSubscriber(): Subscriber {
  if (!global.__pg_listen_subscriber__) {
    const subscriber = createSubscriber(getConfig());

    subscriber.events.on("error", (err) => {
      console.error("pg-listen fatal error:", err);
    });

    global.__pg_listen_subscriber__ = subscriber;
    console.log('created pg-listen subscriber');
  }
  console.log('returning pg-listen subscriber');
  return global.__pg_listen_subscriber__!;
}

export async function ensureConnectedAndListening(channel: string): Promise<Subscriber> {
  const subscriber = getSubscriber();
  try {
    await subscriber.connect();
  } catch (e) {
    // connect may throw if already connected; pg-listen is idempotent enough but we guard anyway
    // console.error('pg-listen connect error:', e);
  }

  // only listen to the channel if it's not already listening
  if (!subscriber.getSubscribedChannels().includes(channel)) {
    await subscriber.listenTo(channel);
    console.log('listening to channel', channel);
  }
  return subscriber;
}


