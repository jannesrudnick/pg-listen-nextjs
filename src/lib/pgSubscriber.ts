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

function getConfig(): PgListenConfig {
  return {
    host: ensure(process.env.DB_HOST),
    port: parseInt(ensure(process.env.DB_PORT)),
    database: ensure(process.env.DB_NAME),
    user: ensure(process.env.DB_USER),
    password: ensure(process.env.DB_PASSWORD),
  };
}

let subscriber: Subscriber | undefined;
export async function getSubscriber(): Promise<Subscriber> {
  if (!subscriber) {
    console.log('creating pg-listen subscriber');
    subscriber = createSubscriber(getConfig());
    await subscriber.connect();
  } else {
    console.log('using existing pg-listen subscriber');
  }

  subscriber.events.on("error", (err) => {
    console.error("pg-listen fatal error:", err);
  });

  return subscriber;
}

