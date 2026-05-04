"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Info, X, AlertCircle, Bell } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastKind = "success" | "error" | "info" | "incoming";

export type ToastInput = {
  title: string;
  description?: string;
  kind?: ToastKind;
  duration?: number;
  sound?: boolean | "incoming" | "success";
};

type ToastItem = Required<Omit<ToastInput, "sound">> & {
  id: number;
};

type ToastContextValue = {
  show: (input: ToastInput) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  incoming: (title: string, description?: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION = 3800;

const ICONS: Record<ToastKind, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  incoming: Bell,
};

const STYLES: Record<ToastKind, string> = {
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-100",
  error:
    "border-red-200 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/70 dark:text-red-100",
  info: "border-border bg-card text-foreground",
  incoming:
    "border-foreground/20 bg-foreground text-background dark:border-foreground/30",
};

const ICON_STYLES: Record<ToastKind, string> = {
  success: "text-emerald-600 dark:text-emerald-300",
  error: "text-red-600 dark:text-red-300",
  info: "text-muted-foreground",
  incoming: "text-background/90",
};

export function ToasterProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const playSound = useCallback((variant: "incoming" | "success") => {
    if (typeof window === "undefined") return;
    try {
      const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return;
      const ctx = audioRef.current ?? new Ctx();
      audioRef.current = ctx;
      if (ctx.state === "suspended") void ctx.resume();

      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.connect(ctx.destination);

      // Two-note chime; "incoming" rises (alert), "success" descends (calm confirm).
      const notes =
        variant === "incoming"
          ? [
              { f: 880, t: 0 },
              { f: 1320, t: 0.13 },
            ]
          : [
              { f: 1175, t: 0 },
              { f: 880, t: 0.1 },
            ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.f, now + n.t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + n.t);
        g.gain.exponentialRampToValueAtTime(0.06, now + n.t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + 0.22);
        osc.connect(g).connect(ctx.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + 0.24);
      }
    } catch {
      // Audio unavailable — silently skip.
    }
  }, []);

  const show = useCallback<ToastContextValue["show"]>(
    (input) => {
      const id = ++idRef.current;
      const kind = input.kind ?? "info";
      const item: ToastItem = {
        id,
        kind,
        title: input.title,
        description: input.description ?? "",
        duration: input.duration ?? DEFAULT_DURATION,
      };
      setItems((prev) => [...prev, item]);

      const soundChoice = input.sound;
      if (soundChoice !== false) {
        if (soundChoice === "incoming" || kind === "incoming") {
          playSound("incoming");
        } else if (soundChoice === "success" || kind === "success") {
          playSound("success");
        }
      }

      if (item.duration > 0) {
        window.setTimeout(() => dismiss(id), item.duration);
      }
    },
    [dismiss, playSound],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      show,
      success: (title, description) =>
        show({ title, description, kind: "success" }),
      error: (title, description) =>
        show({ title, description, kind: "error" }),
      info: (title, description) =>
        show({ title, description, kind: "info" }),
      incoming: (title, description) =>
        show({ title, description, kind: "incoming" }),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (ctx) return ctx;
  // Graceful fallback so callers never crash if provider is missing.
  return {
    show: () => {},
    success: () => {},
    error: () => {},
    info: () => {},
    incoming: () => {},
  };
}

function ToastViewport({
  items,
  onDismiss,
}: {
  items: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  // Unlock audio on first user gesture so iOS Safari allows sound later.
  useEffect(() => {
    function unlock() {
      try {
        const Ctx =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctx) return;
        new Ctx().resume().catch(() => {});
      } catch {
        /* noop */
      }
      window.removeEventListener("pointerdown", unlock);
    }
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:bottom-4 sm:right-4 sm:left-auto sm:items-end sm:px-0 sm:pb-0"
    >
      <AnimatePresence initial={false}>
        {items.map((t) => {
          const Icon = ICONS[t.kind];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ type: "spring", damping: 24, stiffness: 280 }}
              className={cn(
                "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border px-3.5 py-3 shadow-lg backdrop-blur",
                STYLES[t.kind],
              )}
              role={t.kind === "error" ? "alert" : "status"}
            >
              <Icon
                className={cn("mt-0.5 h-4 w-4 shrink-0", ICON_STYLES[t.kind])}
                aria-hidden
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-medium leading-snug">{t.title}</p>
                {t.description && (
                  <p className="text-xs leading-snug opacity-80">
                    {t.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(t.id)}
                aria-label="Fermer"
                className="-mr-1 -mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-60 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
