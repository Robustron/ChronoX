"use client";

import { io, type Socket } from "socket.io-client";

let socketRef: Socket | null = null;

export function getChronoxSocket() {
  if (!socketRef) {
    socketRef = io({
      transports: ["websocket", "polling"],
    });
  }

  return socketRef;
}
