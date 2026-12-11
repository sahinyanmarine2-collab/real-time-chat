import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "https://real-time-chat-backend-vg7v.onrender.com";

export function createSocketConnection(token) {
  return io(SOCKET_URL, {
    auth: { token },
    extraHeaders: {
      token: token,
      Authorization: `Bearer ${token}`,
    },
    transports: ["websocket", "polling"],
  });
}
