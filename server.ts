import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { bootstrapPlatform } from "./src/server/bootstrap";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = Number(process.env.PORT ?? 3000);

async function main() {
  const app = next({
    dev,
    hostname,
    port,
  });
  const handle = app.getRequestHandler();

  await app.prepare();

  const httpServer = createServer((req, res) => {
    void handle(req, res);
  });

  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  io.on("connection", (socket) => {
    socket.emit("chronox:welcome", {
      connectedAt: new Date().toISOString(),
    });
  });

  await bootstrapPlatform(io);

  httpServer.listen(port, hostname, () => {
    console.log(`CronoX ready on http://localhost:${port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
