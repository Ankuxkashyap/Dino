import { io, Socket } from "socket.io-client";
import { useMemo } from "react";

export function useSocket(): Socket {
  // Create only once
  return useMemo(
    () => io("http://localhost:4000", { autoConnect: false, withCredentials: true }),
    [],
  );
}
