import { useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";

export function useAccessLog() {
  const logged = useRef(false);
  const registrar = trpc.logs.registrarAcesso.useMutation();

  useEffect(() => {
    if (logged.current) return;
    logged.current = true;

    const dispositivo = [
      navigator.userAgent.substring(0, 200),
      `${window.screen.width}x${window.screen.height}`,
      navigator.language,
    ].join(" | ");

    registrar.mutate({ dispositivo });
  }, []);
}
