"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export type QueuedRequest = {
  id: string;
  screen: string;
  url: string;
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  body?: string;
  createdAt: number;
};

const STORAGE_KEY = "hinthar_browser_sync_queue_v1";

type BrowserSyncContextValue = {
  queue: QueuedRequest[];
  syncError: string;
  enqueueRequest: (req: Omit<QueuedRequest, "id" | "createdAt" | "screen"> & { screen?: string }) => void;
  flushQueue: (screenFilter?: string) => Promise<void>;
};

const BrowserSyncContext = createContext<BrowserSyncContextValue | null>(null);

export function BrowserSyncStoreProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);

  const [queue, setQueue] = useState<QueuedRequest[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [syncError, setSyncError] = useState("");

  const queueRef = useRef<QueuedRequest[]>([]);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const flushQueue = useCallback(async (screenFilter?: string) => {
    const current = queueRef.current;
    const targets = screenFilter ? current.filter((q) => q.screen === screenFilter) : current;
    if (targets.length === 0) return;

    const succeededIds = new Set<string>();
    for (const item of targets) {
      try {
        const res = await fetch(item.url, {
          method: item.method,
          headers: item.body ? { "Content-Type": "application/json" } : undefined,
          body: item.body,
        });
        if (res.ok || res.status === 404) {
          succeededIds.add(item.id);
        } else {
          const data = await res.json().catch(() => ({}));
          const msg = Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || `Sync failed (${res.status})`;
          setSyncError(msg);
        }
      } catch {
        setSyncError("Network error while syncing browser changes.");
      }
    }

    if (succeededIds.size > 0) {
      setQueue((prev) => prev.filter((q) => !succeededIds.has(q.id)));
    }
  }, []);

  // Hydrate on mount and flush any items left over from a page refresh
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      let hasLeftover = false;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setQueue(parsed);
            queueRef.current = parsed;
            hasLeftover = true;
          }
        }
      } catch {
        // Ignore corrupt storage
      }
      setHydrated(true);
      if (hasLeftover) {
        void flushQueue();
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [flushQueue]);

  // Persist queue synchronously to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, queue]);

  // Auto-flush when switching to another screen
  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    if (prev && prev !== pathname) {
      const hasForPrev = queueRef.current.some((q) => q.screen === prev);
      if (hasForPrev) {
        void flushQueue(prev);
      }
    }
  }, [pathname, flushQueue]);

  // Keepalive flush on browser refresh / tab close
  useEffect(() => {
    const onPageHide = () => {
      const current = queueRef.current;
      for (const item of current) {
        try {
          void fetch(item.url, {
            method: item.method,
            headers: item.body ? { "Content-Type": "application/json" } : undefined,
            body: item.body,
            keepalive: true,
          });
        } catch {
          // Remains in localStorage for mount recovery
        }
      }
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, []);

  const enqueueRequest = useCallback(
    (req: Omit<QueuedRequest, "id" | "createdAt" | "screen"> & { screen?: string }) => {
      setSyncError("");
      const entry: QueuedRequest = {
        id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        screen: req.screen ?? pathname,
        url: req.url,
        method: req.method,
        body: req.body,
        createdAt: Date.now(),
      };
      setQueue((prev) => [...prev, entry]);
    },
    [pathname]
  );

  const value = useMemo<BrowserSyncContextValue>(
    () => ({ queue, syncError, enqueueRequest, flushQueue }),
    [queue, syncError, enqueueRequest, flushQueue]
  );

  return <BrowserSyncContext.Provider value={value}>{children}</BrowserSyncContext.Provider>;
}

export function useBrowserSyncStore() {
  const ctx = useContext(BrowserSyncContext);
  if (!ctx) throw new Error("useBrowserSyncStore must be used inside BrowserSyncStoreProvider");
  return ctx;
}
