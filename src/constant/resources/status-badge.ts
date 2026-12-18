export type SemanticTone = "emerald" | "amber" | "sky" | "zinc" | "red";

const TONE_CLASSES: Record<SemanticTone, string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  sky: "bg-sky-50 text-sky-700 border-sky-200",
  zinc: "bg-zinc-100 text-zinc-700 border-zinc-200",
  red: "bg-red-50 text-red-700 border-red-200",
};

export function getStatusTone(raw?: string | null): SemanticTone {
  const s = (raw || "").trim().toUpperCase();
  if (["ACTIVE", "PRESENT", "ARRIVED", "COMMITTED", "OPEN", "PUBLISHED", "VALID"].includes(s)) {
    return "emerald";
  }
  if (["FROZEN", "DRY_RUN", "VALIDATED", "PENDING", "LEAVE", "LATE", "SUBSTITUTE"].includes(s)) {
    return s === "FROZEN" ? "sky" : "amber";
  }
  if (["ERROR", "FAILED", "ABSENT", "REJECTED"].includes(s)) {
    return "red";
  }
  return "zinc";
}

export function getStatusChipClass(raw?: string | null): string {
  return `inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${TONE_CLASSES[getStatusTone(raw)]}`;
}
