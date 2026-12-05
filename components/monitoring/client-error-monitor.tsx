"use client";

import { useEffect } from "react";

export function ClientErrorMonitor() {
  useEffect(() => {
    const send = (payload: Record<string, unknown>) => {
      const body = JSON.stringify({ ...payload, path: window.location.pathname, userAgent: navigator.userAgent });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/monitoring/client-error", new Blob([body], { type: "application/json" }));
      else fetch("/api/monitoring/client-error", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => undefined);
    };
    const onError = (event: ErrorEvent) => send({ type: "error", message: event.message, source: event.filename, line: event.lineno, column: event.colno, stack: event.error?.stack });
    const onRejection = (event: PromiseRejectionEvent) => send({ type: "unhandled_rejection", message: event.reason instanceof Error ? event.reason.message : String(event.reason), stack: event.reason instanceof Error ? event.reason.stack : undefined });
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => { window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onRejection); };
  }, []);
  return null;
}
