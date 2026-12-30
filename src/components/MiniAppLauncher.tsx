"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  LayoutGrid,
  ListChecks,
  Megaphone,
  QrCode,
  Shield,
  Snowflake,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Drawer } from "@/components/Drawer";
import { useAuth } from "@/components/AuthProvider";
import {
  getGroupedVisibleModulesForRole,
  type AppGroupKey,
  type CoreNavIcon,
} from "@/constant/routing/role-menu-registry";

function TileIcon({ icon }: { icon: CoreNavIcon }) {
  const cls = "h-5 w-5 sm:h-6 sm:w-6";
  switch (icon) {
    case "directory":
      return <Users className={cls} />;
    case "attendance":
      return <ClipboardCheck className={cls} />;
    case "teacher-attendance":
      return <UserCheck className={cls} />;
    case "snowflake":
      return <Snowflake className={cls} />;
    case "megaphone":
      return <Megaphone className={cls} />;
    case "qr":
      return <QrCode className={cls} />;
    case "calendar":
      return <Calendar className={cls} />;
    case "schedule":
      return <Clock className={cls} />;
    case "teachers":
      return <Users className={cls} />;
    case "payroll":
      return <Wallet className={cls} />;
    case "shield":
      return <Shield className={cls} />;
    default:
      return <LayoutGrid className={cls} />;
  }
}

interface MissingStudentItem {
  id: number;
  uniqueCode: string;
  name: string;
  className: string;
}

interface TimelineSlot {
  id: string;
  startTime: string;
  endTime: string;
  subject: string;
  className: string;
  teacherName: string;
  room: string;
}

function StudentServiceMiniDashboard() {
  const [arrivedCount, setArrivedCount] = useState<number | null>(null);
  const [missingList, setMissingList] = useState<MissingStudentItem[]>([]);
  const [showMissingModal, setShowMissingModal] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [checkRes, stRes] = await Promise.all([
          fetch("/api/check-ins", { cache: "no-store" }),
          fetch("/api/students", { cache: "no-store" }),
        ]);
        const checkData = checkRes.ok ? await checkRes.json().catch(() => null) : null;
        const stData = stRes.ok ? await stRes.json().catch(() => null) : null;
        if (!active) return;

        const arrivedRows: Array<Record<string, unknown>> = Array.isArray(checkData)
          ? checkData
          : Array.isArray(checkData?.checkIns)
            ? checkData.checkIns
            : Array.isArray(checkData?.rows)
              ? checkData.rows
              : [];

        const arrivedIds = new Set<number>();
        const arrivedCodes = new Set<string>();
        for (const r of arrivedRows) {
          if (typeof r.studentId === "number") arrivedIds.add(r.studentId);
          const st = r.student as Record<string, unknown> | undefined;
          if (typeof st?.id === "number") arrivedIds.add(st.id);
          if (typeof r.uniqueCode === "string") arrivedCodes.add(r.uniqueCode.toUpperCase());
          if (typeof st?.uniqueCode === "string") arrivedCodes.add(st.uniqueCode.toUpperCase());
        }

        const allStudents: Array<Record<string, unknown>> = Array.isArray(stData?.students)
          ? stData.students
          : Array.isArray(stData)
            ? stData
            : [];

        const activeStudents = allStudents.filter(
          (s) => !s.isFrozen && !s.deletedAt && String(s.accountStatus || "ACTIVE").toUpperCase() === "ACTIVE",
        );

        const missing: MissingStudentItem[] = [];
        for (const s of activeStudents) {
          const id = Number(s.id ?? 0);
          const code = String(s.uniqueCode ?? "").toUpperCase();
          if (!arrivedIds.has(id) && (!code || !arrivedCodes.has(code))) {
            missing.push({
              id,
              uniqueCode: String(s.uniqueCode ?? ""),
              name: String(s.name ?? s.fullName ?? ""),
              className: String(s.className ?? (s.classGroup as Record<string, unknown> | undefined)?.title ?? "—"),
            });
          }
        }

        setArrivedCount(arrivedRows.length);
        setMissingList(missing);
      } catch {
        if (!active) return;
        setArrivedCount(0);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <Link
          href="/student-service/check-in"
          className="hinthar-card p-3.5 sm:p-4 hover:bg-[var(--hinthar-navy-light)]/45 transition"
        >
          <div className="flex items-center justify-between text-[var(--hinthar-muted)]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Check-In Today</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--hinthar-navy)]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[var(--hinthar-navy)]">
            {arrivedCount === null ? "…" : arrivedCount}
          </p>
        </Link>

        <button
          type="button"
          onClick={() => setShowMissingModal(true)}
          className="hinthar-card text-left p-3.5 sm:p-4 hover:bg-[var(--hinthar-gold-light)]/45 transition"
        >
          <div className="flex items-center justify-between text-[var(--hinthar-muted)]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Not Arrived</span>
            <ListChecks className="h-4 w-4 text-[var(--hinthar-gold-hover)]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[var(--hinthar-navy)]">
            {arrivedCount === null ? "…" : missingList.length}
          </p>
        </button>
      </div>

      <Drawer
        open={showMissingModal}
        onClose={() => setShowMissingModal(false)}
        title={`Not Arrived Today (${missingList.length})`}
        widthClass="max-w-md"
      >
        <div className="divide-y divide-[var(--hinthar-border)]/70">
          {missingList.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--hinthar-muted)]">
              All active students have arrived today.
            </p>
          ) : (
            missingList.map((st) => (
              <div key={st.id} className="flex items-center justify-between py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-bold text-[var(--hinthar-navy)]">{st.name}</p>
                  <p className="text-[11px] text-[var(--hinthar-muted)]">{st.uniqueCode}</p>
                </div>
                <span className="shrink-0 border border-[var(--hinthar-border)] bg-[var(--hinthar-navy-light)] px-2 py-0.5 text-[11px] font-bold text-[var(--hinthar-navy)]">
                  {st.className}
                </span>
              </div>
            ))
          )}
        </div>
      </Drawer>
    </>
  );
}

function AcademicTimelineMiniDashboard() {
  const [slots, setSlots] = useState<TimelineSlot[] | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/schedules", { cache: "no-store" });
        const data = res.ok ? await res.json().catch(() => []) : [];
        if (!active) return;

        // Current ISO day of week in Asia/Yangon (1=Mon..7=Sun)
        const now = new Date();
        const yangonDay = new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Yangon",
          weekday: "short",
        }).format(now);
        const dayMap: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
        const todayNum = dayMap[yangonDay] ?? 1;

        const rows: Array<Record<string, unknown>> = Array.isArray(data)
          ? data
          : Array.isArray(data?.schedules)
            ? data.schedules
            : [];

        const todaySlots = rows
          .filter((r) => Number(r.dayOfWeek) === todayNum && r.isActive !== false && !r.deletedAt)
          .sort((a, b) => String(a.startTime ?? "").localeCompare(String(b.startTime ?? "")))
          .slice(0, 6)
          .map((r) => {
            const cls = r.classGroup as Record<string, unknown> | undefined;
            const course = r.course as Record<string, unknown> | undefined;
            const teacher = r.teacher as Record<string, unknown> | undefined;
            return {
              id: String(r.id ?? ""),
              startTime: String(r.startTime ?? ""),
              endTime: String(r.endTime ?? ""),
              subject: String(course?.title ?? r.subject ?? "Class"),
              className: String(cls?.title ?? "—"),
              teacherName: String(teacher?.fullName ?? teacher?.name ?? "TBD"),
              room: String(r.room ?? ""),
            };
          });

        setSlots(todaySlots);
      } catch {
        if (!active) return;
        setSlots([]);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="hinthar-card p-4 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-[var(--hinthar-navy)]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--hinthar-navy)]">
            Today&apos;s Timeline Schedule
          </h2>
        </div>
        <Link href="/academic/schedules" className="text-[11px] font-bold text-[var(--hinthar-navy)] hover:underline">
          Full Schedule &rarr;
        </Link>
      </div>

      {slots === null ? (
        <p className="text-xs text-[var(--hinthar-muted)]">Loading today&apos;s classes...</p>
      ) : slots.length === 0 ? (
        <p className="text-xs text-[var(--hinthar-muted)]">No classes scheduled for today.</p>
      ) : (
        <div className="divide-y divide-[var(--hinthar-border)]/70">
          {slots.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-2 py-2 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0 border border-[var(--hinthar-gold)] bg-[var(--hinthar-gold-light)] px-2 py-1 text-[11px] font-bold text-[var(--hinthar-navy)]">
                  {s.startTime}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-bold text-[var(--hinthar-navy)]">
                    {s.className} · {s.subject}
                  </p>
                  <p className="truncate text-[11px] text-[var(--hinthar-muted)]">
                    {s.teacherName}
                    {s.room ? ` · ${s.room}` : ""}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[11px] text-[var(--hinthar-muted)]">{s.endTime}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MiniAppLauncher({
  appKey,
  title,
}: {
  appKey: Exclude<AppGroupKey, "overview" | "governance">;
  title: string;
  accentClass?: string;
}) {
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();
  const group = getGroupedVisibleModulesForRole(role).find((g) => g.key === appKey);
  const items = group?.items ?? [];

  return (
    <AdminShell title={title} hidePageTitle>
      <div className="mx-auto max-w-5xl space-y-4 sm:space-y-5">
        <div className="border border-[var(--hinthar-gold)] border-b-[3px] bg-[var(--hinthar-navy)] px-5 py-4 sm:p-6 text-white shadow-[var(--hinthar-shadow)]">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">{title}</h1>
        </div>

        {appKey === "student-service" && <StudentServiceMiniDashboard />}
        {appKey === "academic" && <AcademicTimelineMiniDashboard />}

        {items.length === 0 ? (
          <div className="hinthar-card p-8 text-center text-sm text-[var(--hinthar-muted)]">
            No modules available for your role in this mini-app.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-3.5">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hinthar-card group flex flex-col items-center justify-center p-3 sm:p-4 text-center transition hover:bg-[var(--hinthar-navy-light)]/50"
              >
                <span className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center border border-[var(--hinthar-gold)] bg-[var(--hinthar-navy-light)] text-[var(--hinthar-navy)] group-hover:bg-[var(--hinthar-navy)] group-hover:text-[var(--hinthar-gold)] transition-all">
                  <TileIcon icon={item.icon} />
                </span>
                <h2 className="mt-2 text-xs font-bold leading-tight text-[var(--hinthar-navy)] line-clamp-2">
                  {item.label}
                </h2>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
