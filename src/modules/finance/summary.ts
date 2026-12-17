import { revalidateTag, unstable_cache } from "next/cache";
import { requirePermission } from "@/core/auth/permissions";

export const FINANCE_SUMMARY_TAG = "finance-summary";

export interface FinanceSummaryData {
  collectedMmk: number;
  dueMmk: number;
  collectionRatePct: number;
  overdueInvoices: number;
  revenueTrend: Array<{ label: string; value: number }>;
}

const fetchFinanceSummaryCached = unstable_cache(
  async (
    organizationId: string,
    campusId: string | null,
    term: string,
  ): Promise<FinanceSummaryData> => {
    void organizationId;
    void campusId;
    const isPrevTerm = term === "2026-T1";
    const collectedMmk = isPrevTerm ? 42_500_000 : 48_200_000;
    const dueMmk = isPrevTerm ? 50_000_000 : 54_000_000;
    return {
      collectedMmk,
      dueMmk,
      collectionRatePct: Math.round((collectedMmk / dueMmk) * 1000) / 10,
      overdueInvoices: isPrevTerm ? 9 : 6,
      revenueTrend: [
        { label: "Sep", value: 38.4 },
        { label: "Oct", value: 41.2 },
        { label: "Nov", value: 42.5 },
        { label: "Dec", value: 48.2 },
      ],
    };
  },
  ["finance-summary"],
  { revalidate: 60, tags: [FINANCE_SUMMARY_TAG] },
);

export async function getFinanceSummary(
  campusId: string | null,
  term: string,
): Promise<FinanceSummaryData> {
  const session = await requirePermission("finance.read", campusId);
  return fetchFinanceSummaryCached(session.organizationId, campusId, term);
}

export async function revalidateFinanceSummary(): Promise<void> {
  revalidateTag(FINANCE_SUMMARY_TAG, "max");
}
