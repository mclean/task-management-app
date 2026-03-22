import { useEffect, useRef, useCallback } from "react";
import { io, Socket } from "socket.io-client";

interface SocketEvents {
  "task-created": (task: any) => void;
  "task-updated": (task: any) => void;
  "task-moved": (data: { taskId: string; column: string; position: number; task: any }) => void;
  "task-deleted": (data: { taskId: string }) => void;
  "user-active": (data: { user: { id: string; name: string }; socketId: string }) => void;
}

export function useSocket(boardId: string | null, handlers: Partial<SocketEvents>) {
  const socketRef = useRef<Socket | null>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!boardId) return;

    const token = localStorage.getItem("token");
    const socket = io(window.location.origin, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join-board", { boardId });
    });

    socket.on("task-created", (task) => handlersRef.current["task-created"]?.(task));
    socket.on("task-updated", (task) => handlersRef.current["task-updated"]?.(task));
    socket.on("task-moved", (data) => handlersRef.current["task-moved"]?.(data));
    socket.on("task-deleted", (data) => handlersRef.current["task-deleted"]?.(data));
    socket.on("user-active", (data) => handlersRef.current["user-active"]?.(data));

    return () => {
      socket.emit("leave-board", { boardId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [boardId]);

  const emitUserActive = useCallback((user: { id: string; name: string }) => {
    if (socketRef.current && boardId) {
      socketRef.current.emit("user-active", { boardId, user });
    }
  }, [boardId]);

  return { socket: socketRef.current, emitUserActive };
}
