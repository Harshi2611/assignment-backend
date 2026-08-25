import http from "http";
import { Server } from "socket.io";

export let io: Server;

export const initSocket = (server: http.Server) => {
  io = new Server(server, { cors: { origin: "*" } });

  io.on("connection", (socket) => {
    socket.on("join:org", (organizationId: string) => {
      socket.join(`org:${organizationId}`);
    });
  });

  return io;
};
