"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toaster";

const POLL_INTERVAL_MS = 20_000;

export function NewMessagePoller({
  initialCount,
}: {
  initialCount: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const lastSeenRef = useRef(initialCount);

  useEffect(() => {
    lastSeenRef.current = initialCount;
  }, [initialCount]);

  useEffect(() => {
    let cancelled = false;
    let timer: number | null = null;

    async function tick() {
      if (cancelled || document.hidden) return;
      try {
        const res = await fetch("/api/submissions/count", {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { count?: number };
        const count = typeof data?.count === "number" ? data.count : null;
        if (count == null) return;

        if (count > lastSeenRef.current) {
          const delta = count - lastSeenRef.current;
          lastSeenRef.current = count;
          toast.incoming(
            delta === 1
              ? "Nouvelle demande reçue"
              : `${delta} nouvelles demandes reçues`,
            "Mise à jour de la boîte…",
          );
          router.refresh();
        } else if (count < lastSeenRef.current) {
          // Reset baseline if backend count shrunk (e.g. deletion).
          lastSeenRef.current = count;
        }
      } catch {
        // Network blip — retry next tick.
      }
    }

    function schedule() {
      timer = window.setTimeout(async () => {
        await tick();
        schedule();
      }, POLL_INTERVAL_MS);
    }

    function onVisible() {
      if (!document.hidden) tick();
    }

    document.addEventListener("visibilitychange", onVisible);
    schedule();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, toast]);

  return null;
}
