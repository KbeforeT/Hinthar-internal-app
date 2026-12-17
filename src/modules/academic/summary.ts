import { revalidateTag, unstable_cache } from "next/cache";
import { requirePermission } from "@/core/auth/permissions";

export const ACADEMIC_SUMMARY_TAG = "academic-summary";

export interface AcademicSummaryData {
  pendingApprovals: number;
  approvalsDelta: string;
  gradesNotSubmitted: number;
  activeSchedulesCount: number;
  passRatePct: number;
}

const fetchAcademicSummaryCached = unstable_cache(
  async (
    organizationId: string,
    campusId: string | null,
    term: string,
  ): Promise<AcademicSummaryData> => {
    void organizationId;
    void campusId;
    const isPrevTerm = term === "2026-T1";
    return {
      pendingApprovals: isPrevTerm ? 2 : 5,
      approvalsDelta: isPrevTerm ? "-3 vs prior term" : "+3 pending",
      gradesNotSubmitted: isPrevTerm ? 1 : 4,
      activeSchedulesCount: 24,
      passRatePct: isPrevTerm ? 91.2 : 92.6,
    };
  },
  ["academic-summary"],
  { revalidate: 60, tags: [ACADEMIC_SUMMARY_TAG] },
);

export async function getAcademicSummary(
  campusId: string | null,
  term: string,
): Promise<AcademicSummaryData> {
  const session = await requirePermission("academic.read", campusId);
  return fetchAcademicSummaryCached(session.organizationId, campusId, term);
}

export async function revalidateAcademicSummary(): Promise<void> {
  revalidateTag(ACADEMIC_SUMMARY_TAG, "max");
}
