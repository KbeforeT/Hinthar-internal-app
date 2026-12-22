export interface V2Level {
  id: string;
  levelCode: string;
  levelName: string;
}

export interface V2Major {
  id: string;
  majorCode: string;
  majorName: string;
}

export interface V2Batch {
  id: string;
  batchCode: string;
  levelId: string;
  startDate: string;
  endDate: string;
  level?: V2Level;
}

export interface V2PlacementQuestion {
  id: string;
  levelId: string;
  majorId: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  points: number;
  correctOption?: "A" | "B" | "C" | "D";
}

export interface V2PlacementTest {
  id: string;
  applicantName: string;
  email: string;
  phoneNumber?: string | null;
  levelId: string;
  majorId: string;
  takenAt: string;
  totalScore: number;
  maxScore: number;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  resultReleaseDate?: string | null;
  level?: V2Level;
  major?: V2Major;
  student?: { id: string; studentCode: string } | null;
  application?: { id: string; status: string } | null;
}

export async function v2Fetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const res = await fetch(`/api/v2/${path.replace(/^\//, "")}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
    cache: "no-store",
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      (data && (data.message || data.error)) || `Request failed (${res.status})`;
    throw new Error(Array.isArray(message) ? message.join(", ") : String(message));
  }
  return data as T;
}
