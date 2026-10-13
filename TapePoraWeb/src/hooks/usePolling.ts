import { useEffect } from "react";

/// Refresca datos cada N milisegundos (la spec define 10 segundos).
export function usePolling(callback: () => void, ms = 10000) {
  useEffect(() => {
    callback();
    const id = setInterval(callback, ms);
    return () => clearInterval(id);
  }, [callback, ms]);
}
