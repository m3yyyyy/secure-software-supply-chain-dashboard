import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 4400);
const host = process.env.HOST ?? "127.0.0.1";
if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error("PORT must be an integer between 1 and 65535.");

const server = createApp().listen(port, host, () => {
  console.log(JSON.stringify({ level: "info", message: "server.ready", host, port, mode: "local-simulation" }));
});

const shutdown = () => server.close(() => process.exit(0));
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
