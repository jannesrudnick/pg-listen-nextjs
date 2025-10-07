# Next.js + pg-listen: Live UI with Server-Sent Events (SSE)

This project demonstrates how to update a UI in real-time using PostgreSQL `LISTEN/NOTIFY`, the Node.js library `pg-listen`, and Next.js. Database changes trigger server events that are streamed to the browser via SSE, allowing the frontend to adapt dynamically.

![Screenshot](./screenshot.png)

## Tech Stack

- Next.js App Router (SSE route at `src/app/api/events/route.ts`)
- React
- `pg-listen` (PostgreSQL LISTEN/NOTIFY)
- Server-Sent Events (SSE)

## Requirements

- Node.js 18+
- PostgreSQL (with access credentials)

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Configure environment: Create a `.env` file in the project root with your database credentials.

```bash
DB_HOST=localhost
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=postgres
```

3. Start the dev server:

```bash
npm run dev
```

4. Open browser: `http://localhost:3000`

The homepage shows a live list of all received events from the database (streamed via `/api/events`).

5. Database Setup (LISTEN/NOTIFY)

For events to arrive, PostgreSQL must notify via `NOTIFY row_changes` when your tables change. A typical setup is a trigger function that sends JSON with the change on `INSERT/UPDATE/DELETE`.

Example (replace `public.todo` with your table):

```sql
-- 1) Function that sends changes as JSON to the 'row_changes' channel
CREATE OR REPLACE FUNCTION public.notify_row_changes() RETURNS trigger AS $$
DECLARE
  payload jsonb;
BEGIN
  IF (TG_OP = 'INSERT') THEN
    payload := jsonb_build_object(
      'operation', TG_OP,
      'schema', TG_TABLE_SCHEMA,
      'table', TG_TABLE_NAME,
      'new', to_jsonb(NEW)
    );
  ELSIF (TG_OP = 'UPDATE') THEN
    payload := jsonb_build_object(
      'operation', TG_OP,
      'schema', TG_TABLE_SCHEMA,
      'table', TG_TABLE_NAME,
      'old', to_jsonb(OLD),
      'new', to_jsonb(NEW)
    );
  ELSIF (TG_OP = 'DELETE') THEN
    payload := jsonb_build_object(
      'operation', TG_OP,
      'schema', TG_TABLE_SCHEMA,
      'table', TG_TABLE_NAME,
      'old', to_jsonb(OLD)
    );
  END IF;

  PERFORM pg_notify('row_changes', payload::text);
  RETURN NULL; -- AFTER trigger, don't return a row
END;
$$ LANGUAGE plpgsql;

-- 2) Create trigger on the desired table
DROP TRIGGER IF EXISTS notify_row_changes_trigger ON public.todo;
CREATE TRIGGER notify_row_changes_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.todo
FOR EACH ROW EXECUTE FUNCTION public.notify_row_changes();
```

To test, you can then insert/update/delete records in the `public.todo` table (or your table). The payload will appear live in the UI.
