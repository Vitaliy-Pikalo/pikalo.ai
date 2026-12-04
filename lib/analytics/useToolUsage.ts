"use client";
import { useEffect, useRef, useState } from "react";
import { trackUsage } from "./client";

/** One start and first valid rendered result per calculator mount; no input values. */
export function useToolUsage(ready: boolean) {
  const [started, setStarted] = useState(false);
  const completed = useRef(false);
  useEffect(() => {
    if (started && ready && !completed.current) {
      completed.current = true;
      trackUsage("tool_complete");
    }
  }, [started, ready]);
  return () => {
    if (!started) {
      trackUsage("tool_start");
      setStarted(true);
    }
  };
}
