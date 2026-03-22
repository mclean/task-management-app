import { Server, Socket } from "socket.io";

export function registerSocketHandlers(io: Server, socket: Socket): void {
  // Join a board room for real-time updates
  socket.on("join-board", ({ boardId }: { boardId: string }) => {
    socket.join(`board:${boardId}`);
    console.log(`Socket ${socket.id} joined board:${boardId}`);
  });

  // Leave a board room
  socket.on("leave-board", ({ boardId }: { boardId: string }) => {
    socket.leave(`board:${boardId}`);
    console.log(`Socket ${socket.id} left board:${boardId}`);
  });

  // Broadcast cursor/presence (optional collaborative feature)
  socket.on(
    "user-active",
    ({ boardId, user }: { boardId: string; user: { id: string; name: string } }) => {
      socket.to(`board:${boardId}`).emit("user-active", { user, socketId: socket.id });
    }
  );

  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
}
