// Production server, deployable to Deno Deploy.
import { createServerHandler } from "./app.ts";

const port = Number(Deno.env.get("PORT") ?? 8000);

Deno.serve({ port, hostname: "0.0.0.0" }, await createServerHandler());

console.info(`Stoat serving on http://0.0.0.0:${port}`);
