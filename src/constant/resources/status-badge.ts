export type SemanticTone = "emerald" | "amber" | "sky" | "zinc" | "red";

const TONE_CLASSES: Record<SemanticTone, string> = {
  emerald: "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)] border-[var(--hinthar-green)]",
  amber: "bg-[var(--hinthar-gold-light)] text-[var(--hinthar-navy)] border-[var(--hinthar-gold)]",
  sky: "bg-[var(--hinthar-navy-light)] text-[var(--hinthar-navy)] border-[var(--hinthar-navy)]/30",
  zinc: "bg-[var(--hinthar-navy-light)]/60 text-[var(--hinthar-muted)] border-[var(--hinthar-border)]",
  red: "bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] border-[var(--hinthar-red)]",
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
  return `inline-flex items-center border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${TONE_CLASSES[getStatusTone(raw)]}`;
}
