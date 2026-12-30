"use client";

import React, { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";

const STORAGE_KEY = "hinthar.boxCovers.v1";

export type CoverPresetId =
  | "sky-plaid"
  | "slate-circles"
  | "cobalt-pixels"
  | "amber-hex"
  | "ochre-triangles"
  | "cool-facets";

export type CoverValue =
  | { type: "preset"; id: CoverPresetId }
  | { type: "image"; dataUrl: string };

type CoverMap = Record<string, CoverValue>;

const PRESETS: { id: CoverPresetId; label: string; bg: string }[] = [
  { id: "sky-plaid", label: "Sky Grid", bg: "#79b4f2" },
  { id: "slate-circles", label: "Slate Circles", bg: "#b2b8be" },
  { id: "cobalt-pixels", label: "Cobalt Blocks", bg: "#0c7ae3" },
  { id: "amber-hex", label: "Amber Hex", bg: "#e4ba67" },
  { id: "ochre-triangles", label: "Warm Triangles", bg: "#dfb768" },
  { id: "cool-facets", label: "Cool Facets", bg: "#c2c9ce" },
];

const EMPTY_COVERS: CoverMap = {};
let cachedRaw: string | null = null;
let cachedMap: CoverMap = EMPTY_COVERS;
let remoteHydrated = false;
let remotePromise: Promise<void> | null = null;
let lastRemoteFetchAt = 0;
const listeners = new Set<() => void>();

function hydrateRemoteCovers(force = false) {
  if (typeof window === "undefined" || remotePromise) return;
  if (!force && remoteHydrated) return;
  if (force && Date.now() - lastRemoteFetchAt < 2000) return;
  lastRemoteFetchAt = Date.now();
  remotePromise = fetch("/api/card-covers", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      remoteHydrated = true;
      const remote = data?.covers;
      if (!remote || typeof remote !== "object" || Array.isArray(remote)) return;
      const merged: CoverMap = { ...readCoverMap(), ...(remote as CoverMap) };
      const serialized = JSON.stringify(merged);
      try {
        window.localStorage.setItem(STORAGE_KEY, serialized);
        cachedRaw = serialized;
        cachedMap = merged;
      } catch {
        cachedMap = merged;
      }
      listeners.forEach((cb) => cb());
    })
    .catch(() => {
      // Keep localStorage cache on transient network errors
    })
    .finally(() => {
      remotePromise = null;
    });
}

function readCoverMap(): CoverMap {
  if (typeof window === "undefined") return EMPTY_COVERS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedMap;
    cachedRaw = raw;
    if (!raw) {
      cachedMap = EMPTY_COVERS;
      return cachedMap;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedMap =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as CoverMap)
        : EMPTY_COVERS;
    return cachedMap;
  } catch {
    return EMPTY_COVERS;
  }
}

function writeCover(cardKey: string, value: CoverValue | null) {
  if (typeof window === "undefined") return;
  const current = { ...readCoverMap() };
  if (value === null) {
    delete current[cardKey];
  } else {
    current[cardKey] = value;
  }
  const serialized = JSON.stringify(current);
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedMap = current;
  } catch {
    // Ignore storage quota errors cleanly
  }
  listeners.forEach((cb) => cb());
  if (value !== null) {
    void fetch("/api/card-covers", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardKey, ...value }),
    }).catch(() => {
      // Local cache remains intact if backend is offline
    });
  }
}

function subscribeCovers(callback: () => void) {
  listeners.add(callback);
  hydrateRemoteCovers();
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  const onFocus = () => {
    hydrateRemoteCovers(true);
  };
  const onSync = (e: Event) => {
    const detail = (e as CustomEvent<{ entity?: string }>).detail;
    if (detail?.entity === "card-covers") {
      hydrateRemoteCovers(true);
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    window.addEventListener("hinthar:sync", onSync);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("hinthar:sync", onSync);
    }
  };
}

function getServerSnapshot(): CoverMap {
  return EMPTY_COVERS;
}

function resizeImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      if (!src) {
        reject(new Error("Empty image."));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        const maxW = 900;
        const maxH = 480;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

function CoverPatternSvg({ presetId }: { presetId: CoverPresetId }) {
  switch (presetId) {
    case "sky-plaid":
      return (
        <svg viewBox="0 0 360 140" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="140" fill="#7cb5f2" />
          <g opacity="0.32" fill="#2f74c0">
            <rect x="0" y="14" width="360" height="14" />
            <rect x="0" y="44" width="360" height="22" />
            <rect x="0" y="84" width="360" height="16" />
            <rect x="0" y="114" width="360" height="14" />
            <rect x="24" y="0" width="18" height="140" />
            <rect x="76" y="0" width="28" height="140" />
            <rect x="142" y="0" width="16" height="140" />
            <rect x="206" y="0" width="26" height="140" />
            <rect x="272" y="0" width="20" height="140" />
            <rect x="322" y="0" width="18" height="140" />
          </g>
          <g opacity="0.24" fill="#ffffff">
            <rect x="0" y="32" width="360" height="6" />
            <rect x="0" y="70" width="360" height="8" />
            <rect x="54" y="0" width="8" height="140" />
            <rect x="176" y="0" width="10" height="140" />
            <rect x="298" y="0" width="8" height="140" />
          </g>
        </svg>
      );
    case "slate-circles":
      return (
        <svg viewBox="0 0 360 140" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="140" fill="#b4bac0" />
          <circle cx="52" cy="48" r="46" fill="#9ca3aa" opacity="0.55" />
          <circle cx="118" cy="96" r="54" fill="#c7ccd1" opacity="0.65" />
          <circle cx="188" cy="36" r="48" fill="#8f969e" opacity="0.45" />
          <circle cx="256" cy="98" r="52" fill="#d3d7db" opacity="0.6" />
          <circle cx="318" cy="42" r="46" fill="#989fa7" opacity="0.55" />
        </svg>
      );
    case "cobalt-pixels":
      return (
        <svg viewBox="0 0 360 140" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="140" fill="#0d7ae3" />
          <g opacity="0.45">
            <rect x="0" y="0" width="45" height="35" fill="#0760ba" />
            <rect x="45" y="35" width="45" height="35" fill="#278ff2" />
            <rect x="90" y="0" width="45" height="35" fill="#1785ee" />
            <rect x="135" y="70" width="45" height="35" fill="#0553a3" />
            <rect x="180" y="35" width="45" height="35" fill="#3299f7" />
            <rect x="225" y="0" width="45" height="35" fill="#065ab0" />
            <rect x="270" y="70" width="45" height="35" fill="#238cf0" />
            <rect x="315" y="35" width="45" height="35" fill="#0759ad" />
            <rect x="45" y="105" width="45" height="35" fill="#054e99" />
            <rect x="225" y="105" width="45" height="35" fill="#1d86eb" />
          </g>
        </svg>
      );
    case "amber-hex":
      return (
        <svg viewBox="0 0 360 140" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="140" fill="#e6be6c" />
          <polygon points="0,70 60,0 120,70 60,140" fill="#d9ad54" opacity="0.55" />
          <polygon points="120,70 180,0 240,70 180,140" fill="#cfa044" opacity="0.45" />
          <polygon points="240,70 300,0 360,70 300,140" fill="#d9ad54" opacity="0.55" />
          <polygon points="90,35 180,0 270,35 270,105 180,140 90,105" fill="#f0cd80" opacity="0.35" />
        </svg>
      );
    case "ochre-triangles":
      return (
        <svg viewBox="0 0 360 140" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="140" fill="#e0b96a" />
          <polygon points="0,0 90,0 45,70" fill="#cfa24e" opacity="0.55" />
          <polygon points="90,0 180,0 135,70" fill="#ebca82" opacity="0.5" />
          <polygon points="180,0 270,0 225,70" fill="#c99b46" opacity="0.5" />
          <polygon points="270,0 360,0 315,70" fill="#ebca82" opacity="0.45" />
          <polygon points="45,70 135,70 90,140" fill="#c69641" opacity="0.45" />
          <polygon points="135,70 225,70 180,140" fill="#edd08c" opacity="0.55" />
          <polygon points="225,70 315,70 270,140" fill="#c99b46" opacity="0.45" />
        </svg>
      );
    case "cool-facets":
      return (
        <svg viewBox="0 0 360 140" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="140" fill="#c2c8ce" />
          <polygon points="0,0 140,0 85,72 0,95" fill="#b1b8bf" opacity="0.6" />
          <polygon points="140,0 265,0 215,78 85,72" fill="#d2d7dc" opacity="0.6" />
          <polygon points="265,0 360,0 360,82 215,78" fill="#a8b0b8" opacity="0.55" />
          <polygon points="85,72 215,78 165,140 30,140" fill="#aeb6bd" opacity="0.5" />
          <polygon points="215,78 360,82 310,140 165,140" fill="#cfd5da" opacity="0.55" />
        </svg>
      );
  }
}

export function CoverCard({
  cardKey,
  title,
  subtitle,
  footerText,
  footer,
  defaultPreset = "sky-plaid",
  href,
  onClick,
  onQuickCreate,
  quickCreateLabel,
}: {
  cardKey: string;
  title: string;
  subtitle?: string;
  footerText?: string;
  footer?: React.ReactNode;
  defaultPreset?: CoverPresetId;
  href?: string;
  onClick?: () => void;
  onQuickCreate?: () => void;
  quickCreateLabel?: string;
}) {
  const covers = useSyncExternalStore(subscribeCovers, readCoverMap, getServerSnapshot);
  const cover: CoverValue = covers[cardKey] ?? { type: "preset", id: defaultPreset };
  const isCustom = Boolean(covers[cardKey]);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file);
      writeCover(cardKey, { type: "image", dataUrl });
      setPickerOpen(false);
      setMenuOpen(false);
    } catch {
      // Ignore invalid image files
    }
  }

  function handleNavigate() {
    if (pickerOpen || menuOpen) {
      setPickerOpen(false);
      setMenuOpen(false);
      return;
    }
    onClick?.();
  }

  const photoArea = (
    <div className="relative h-24 w-full overflow-hidden border-b border-zinc-200 bg-zinc-100 select-none">
      {cover.type === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover.dataUrl} alt={title} className="h-full w-full object-cover" />
      ) : (
        <CoverPatternSvg presetId={cover.id} />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setMenuOpen(false);
          setPickerOpen((prev) => !prev);
        }}
        title="Change photo"
        aria-label={`Change cover photo for ${title}`}
        className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-zinc-800 shadow-xs backdrop-blur-xs opacity-85 transition hover:bg-white hover:opacity-100"
      >
        <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
          <circle cx="12" cy="13" r="3" />
        </svg>
        <span>Photo</span>
      </button>

      {pickerOpen && (
        <div
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className="absolute inset-0 z-20 flex flex-col justify-between bg-white/95 p-3 backdrop-blur-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-900">Cover Photo</span>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="rounded px-1.5 py-0.5 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              &times;
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {PRESETS.map((p) => {
              const selected = cover.type === "preset" && cover.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  title={p.label}
                  aria-label={p.label}
                  onClick={() => {
                    writeCover(cardKey, { type: "preset", id: p.id });
                    setPickerOpen(false);
                  }}
                  style={{ backgroundColor: p.bg }}
                  className={`h-6 flex-1 rounded border transition ${
                    selected ? "border-zinc-900 ring-2 ring-zinc-900/20" : "border-zinc-300 hover:scale-105"
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)]"
            >
              Upload Photo
            </button>
            {isCustom && (
              <button
                type="button"
                onClick={() => {
                  writeCover(cardKey, { type: "preset", id: defaultPreset });
                  setPickerOpen(false);
                }}
                className="rounded-none border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const lowerBody = (
    <div className="relative flex flex-1 flex-col justify-between p-3">
      <div>
        <h3 className="text-[13px] font-semibold leading-snug text-zinc-900 line-clamp-2">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-[11px] text-zinc-500 truncate">{subtitle}</p>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="text-[11px] text-zinc-500">{footer ?? (footerText || "")}</div>
        <div className="flex items-center gap-1">
          {onQuickCreate && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onQuickCreate();
              }}
              title={quickCreateLabel || `Add ${title}`}
              aria-label={quickCreateLabel || `Add ${title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-none border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
            >
              +
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPickerOpen(false);
              setMenuOpen((prev) => !prev);
            }}
            aria-label={`More actions for ${title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-none text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="5" r="1.75" />
              <circle cx="12" cy="12" r="1.75" />
              <circle cx="12" cy="19" r="1.75" />
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className="absolute right-3 bottom-11 z-30 w-40 rounded-none border border-zinc-200 bg-white py-1 shadow-lg text-xs text-zinc-800"
        >
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              fileInputRef.current?.click();
            }}
            className="block w-full px-3 py-1.5 text-left hover:bg-zinc-100"
          >
            Upload photo
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setPickerOpen(true);
            }}
            className="block w-full px-3 py-1.5 text-left hover:bg-zinc-100"
          >
            Choose cover style
          </button>
          {isCustom && (
            <button
              type="button"
              onClick={() => {
                writeCover(cardKey, { type: "preset", id: defaultPreset });
                setMenuOpen(false);
              }}
              className="block w-full px-3 py-1.5 text-left text-zinc-600 hover:bg-zinc-100"
            >
              Reset cover
            </button>
          )}
        </div>
      )}
    </div>
  );

  const cardClass =
    "group relative flex w-full flex-col overflow-hidden rounded-none border border-black/[0.07] bg-white text-left shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_16px_rgba(0,0,0,0.03)] transition-all duration-200 hover:border-black/[0.12] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]";

  if (href) {
    return (
      <Link href={href} className={cardClass} onClick={() => { setPickerOpen(false); setMenuOpen(false); }}>
        {photoArea}
        {lowerBody}
      </Link>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleNavigate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleNavigate();
        }
      }}
      className={`${cardClass} cursor-pointer`}
    >
      {photoArea}
      {lowerBody}
    </div>
  );
}
