"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";

type State = "idle" | "busy" | "done";

/**
 * Runs an action once per press: the button fills while it works, shows a check, then returns.
 * Presses during that time are ignored, so nobody adds an item twice by tapping again.
 */
export default function MorphButton({
  onAction,
  children,
  busyLabel,
  doneLabel,
  className = "",
}: {
  onAction: (button: HTMLButtonElement) => Promise<void> | void;
  children: ReactNode;
  busyLabel: string;
  doneLabel: string;
  className?: string;
}) {
  const [state, setState] = useState<State>("idle");
  const running = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const run = async (button: HTMLButtonElement) => {
    if (running.current) return;
    running.current = true;
    setState("busy");
    try {
      await onAction(button);
      setState("done");
    } catch (err) {
      running.current = false;
      setState("idle");
      throw err;
    }
    timer.current = setTimeout(() => {
      running.current = false;
      setState("idle");
    }, 1300);
  };

  return (
    <button
      type="button"
      data-state={state}
      aria-disabled={state !== "idle"}
      onClick={(e) => run(e.currentTarget)}
      className={`morph ${className}`}
    >
      <span className="morph-fill" aria-hidden="true" />
      <span className="icon-swap">
        <span data-off={state !== "idle"} aria-hidden={state !== "idle"} className="inline-flex items-center justify-center gap-1.5">
          {children}
        </span>
        <span data-off={state !== "busy"} aria-hidden="true">
          {busyLabel}
        </span>
        <span data-off={state !== "done"} aria-hidden="true" className="inline-flex items-center gap-1.5">
          <Check size={14} strokeWidth={2.5} /> {doneLabel}
        </span>
      </span>
      <span className="sr-only" role="status">
        {state === "done" ? doneLabel : ""}
      </span>
    </button>
  );
}
