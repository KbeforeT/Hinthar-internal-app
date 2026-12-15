/**
 * Semantic status palette (Pattern Standard FE-06)
 * Mirrors TheFlutterBuilderProsApp `constant/resources/app_colors`.
 */
export const STATUS_BADGE_CLASSES = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  present: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  leave: "bg-amber-50 text-amber-700 border-amber-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  inactive: "bg-red-50 text-red-700 border-red-200",
  absent: "bg-red-50 text-red-700 border-red-200",
} as const;
