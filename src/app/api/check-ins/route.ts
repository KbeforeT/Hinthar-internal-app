import { NextResponse } from "next/server";
import { BACKEND_URL, getBackendHeaders, proxyCheckinBackend } from "@/lib/checkin-proxy";

function toText(v: unknown): string {
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return String(v);
  if (v && typeof v === "object") {
    const obj = v as Record<string, unknown>;
    for (const k of ["title", "name", "label", "code"]) {
      if (typeof obj[k] === "string" && obj[k].trim()) return obj[k].trim();
    }
  }
  return "";
}

function extractRows(payload: unknown, keys: string[]): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"));
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter(
          (x): x is Record<string, unknown> => Boolean(x && typeof x === "object")
        );
      }
    }
  }
  return [];
}

async function fetchLatestStudentsMap(headers: Record<string, string>) {
  const byId = new Map<string, Record<string, unknown>>();
  const byCode = new Map<string, Record<string, unknown>>();

  for (const path of ["/student-management", "/students"]) {
    try {
      const res = await fetch(`${BACKEND_URL}${path}`, {
        method: "GET",
        headers,
        cache: "no-store",
      });
      if (!res.ok) continue;
      const json = await res.json().catch(() => ({}));
      const rows = extractRows(json, ["students", "results", "data", "items"]);
      for (const s of rows) {
        const idKey = toText(s.id ?? s.studentId ?? s.student_id);
        const codeKey = toText(
          s.uniqueCode ?? s.unique_code ?? s.studentCode ?? s.student_id
        ).toLowerCase();
        if (idKey) byId.set(idKey, s);
        if (codeKey) byCode.set(codeKey, s);
      }
      if (byId.size > 0 || byCode.size > 0) break;
    } catch {
      // Fall back to roll payload if student service is unreachable
    }
  }

  return { byId, byCode };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || "";
  const headers = await getBackendHeaders(true);

  try {
    const rollRes = await fetch(
      `${BACKEND_URL}/attendance/roll?date=${encodeURIComponent(date)}`,
      { method: "GET", headers, cache: "no-store" }
    );
    const data = await rollRes.json().catch(() => ({}));
    if (!rollRes.ok) {
      const msg = Array.isArray(data?.message)
        ? data.message.join(", ")
        : data?.message || data?.error || "Backend request failed";
      return NextResponse.json({ error: msg }, { status: rollRes.status });
    }

    if (data && typeof data === "object" && Array.isArray(data.roll)) {
      const { byId, byCode } = await fetchLatestStudentsMap(headers);
      data.roll = (data.roll as Record<string, unknown>[]).map((row) => {
        const idKey = toText(row.studentId ?? row.id);
        const codeKey = toText(row.uniqueCode ?? row.unique_code).toLowerCase();
        const latest = (idKey && byId.get(idKey)) || (codeKey && byCode.get(codeKey));
        if (!latest) return row;

        const latestToken =
          toText(latest.checkInToken) ||
          toText(latest.check_in_token) ||
          toText(latest.qrToken) ||
          toText(latest.qrCode) ||
          toText(row.checkInToken);
        const latestClass =
          toText(latest.className) ||
          toText(latest.class_name) ||
          toText(latest.classTitle) ||
          toText(latest.class) ||
          (typeof row.className === "string" ? row.className : null);
        const latestName =
          toText(latest.name) ||
          toText(latest.full_name) ||
          toText(latest.fullName) ||
          toText(row.name);
        const latestCode =
          toText(latest.uniqueCode) ||
          toText(latest.unique_code) ||
          toText(latest.studentCode) ||
          toText(row.uniqueCode);

        return {
          ...row,
          name: latestName || row.name,
          uniqueCode: latestCode || row.uniqueCode,
          className: latestClass || null,
          checkInToken: latestToken,
        };
      });
    }

    return NextResponse.json(data, { status: 200 });
  } catch {
    return proxyCheckinBackend(`/attendance/roll?date=${encodeURIComponent(date)}`, {
      method: "GET",
    });
  }
}

export async function POST(req: Request) {
  const body = await req.text();
  return proxyCheckinBackend("/students/bulk-import", { method: "POST", body });
}

export async function DELETE(req: Request) {
  const body = await req.text();
  return proxyCheckinBackend("/attendance/records/bulk-delete", {
    method: "POST",
    body,
  });
}
