/**
 * Semantic status palette (Pattern Standard FE-06)
 * Mirrors TheFlutterBuilderProsApp `constant/resources/app_colors`.
 */
export const STATUS_BADGE_CLASSES = {
  active: "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)] border-emerald-200",
  present: "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)] border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  leave: "bg-amber-50 text-amber-700 border-amber-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  inactive: "bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] border-red-200",
  absent: "bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] border-red-200",
} as const;
