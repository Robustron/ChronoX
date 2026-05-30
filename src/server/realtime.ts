import type { Server } from "socket.io";
import type { ChronoxRealtimeMessage } from "./event-definitions";

let ioRef: Server | null = null;

export function setRealtimeServer(io: Server) {
  ioRef = io;
}

export function emitChronoxEvent(message: ChronoxRealtimeMessage) {
  ioRef?.emit("chronox:event", message);
}
