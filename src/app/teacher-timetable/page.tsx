"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { CoverCard, type CoverPresetId } from "@/components/CoverCard";
import { useScheduleStore, type ScheduleItem, type TeacherOpt } from "@/components/ScheduleStoreProvider";

const DAYS = [
  { day: 1, label: "Monday" },
  { day: 2, label: "Tuesday" },
  { day: 3, label: "Wednesday" },
  { day: 4, label: "Thursday" },
  { day: 5, label: "Friday" },
  { day: 6, label: "Saturday" },
  { day: 7, label: "Sunday" },
];

const PRESETS: CoverPresetId[] = [
  "cobalt-pixels",
  "sky-plaid",
  "amber-hex",
  "slate-circles",
  "ochre-triangles",
  "cool-facets",
];

function formatTime12h(hhmm: string) {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function teacherDisplayName(t: TeacherOpt) {
  return (t.fullName || t.name || t.teacherCode || "Teacher").trim();
}

type MergedSlot = {
  key: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  subject: string;
  cohortsLabel: string;
  room: string;
};

export default function TeacherTimetablePage() {
  const { meta, schedules, loading, ensureLoaded } = useScheduleStore();
  const [search, setSearch] = useState("");
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);

  useEffect(() => {
    void ensureLoaded();
  }, [ensureLoaded]);

  const teacherSummaries = useMemo(() => {
    const byTeacher = new Map<
      string,
      { subjects: Set<string>; cohorts: Set<string>; slotKeys: Set<string> }
    >();

    for (const sc of schedules) {
      if (!sc.teacher?.id || sc.dayOfWeek < 1 || sc.dayOfWeek > 7) continue;
      let entry = byTeacher.get(sc.teacher.id);
      if (!entry) {
        entry = { subjects: new Set(), cohorts: new Set(), slotKeys: new Set() };
        byTeacher.set(sc.teacher.id, entry);
      }
      if (sc.subject) entry.subjects.add(sc.subject);
      if (sc.classGroup?.title) entry.cohorts.add(sc.classGroup.title);
      entry.slotKeys.add(`${sc.dayOfWeek}|${sc.startTime}|${sc.endTime}`);
    }

    return [...meta.teachers]
      .sort((a, b) => teacherDisplayName(a).localeCompare(teacherDisplayName(b)))
      .map((t) => {
        const stats = byTeacher.get(t.id);
        return {
          teacher: t,
          name: teacherDisplayName(t),
          subjects: stats ? Array.from(stats.subjects).sort() : [],
          cohorts: stats ? Array.from(stats.cohorts).sort() : [],
          slotCount: stats ? stats.slotKeys.size : 0,
        };
      });
  }, [meta.teachers, schedules]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teacherSummaries;
    return teacherSummaries.filter((item) => {
      const hay = [
        item.name,
        item.teacher.teacherCode ?? "",
        ...item.subjects,
        ...item.cohorts,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [teacherSummaries, search]);

  const selectedTeacher = useMemo(
    () => teacherSummaries.find((t) => t.teacher.id === selectedTeacherId) ?? null,
    [teacherSummaries, selectedTeacherId],
  );

  const mergedSchedules = useMemo<MergedSlot[]>(() => {
    if (!selectedTeacherId) return [];
    const mine = schedules.filter(
      (s) => s.teacher?.id === selectedTeacherId && s.dayOfWeek >= 1 && s.dayOfWeek <= 7,
    );
    const groups = new Map<string, ScheduleItem[]>();
    for (const sc of mine) {
      const key = `${sc.dayOfWeek}|${sc.startTime}|${sc.endTime}`;
      const list = groups.get(key);
      if (list) list.push(sc);
      else groups.set(key, [sc]);
    }
    return Array.from(groups.entries())
      .map(([key, list]) => {
        const primary = list[0];
        const cohorts = Array.from(
          new Set(list.map((i) => i.classGroup?.title).filter((v): v is string => Boolean(v))),
        ).sort();
        const subjects = Array.from(
          new Set(list.map((i) => i.subject).filter((v): v is string => Boolean(v))),
        );
        return {
          key,
          dayOfWeek: primary.dayOfWeek,
          startTime: primary.startTime,
          endTime: primary.endTime,
          subject: subjects.join(" / ") || "Class",
          cohortsLabel: cohorts.join(" + ") || "—",
          room: primary.room || "",
        };
      })
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
  }, [schedules, selectedTeacherId]);

  const timeColumns = useMemo(() => {
    const map = new Map<string, { startTime: string; endTime: string }>();
    for (const s of mergedSchedules) {
      const key = `${s.startTime}|${s.endTime}`;
      if (!map.has(key)) map.set(key, { startTime: s.startTime, endTime: s.endTime });
    }
    return Array.from(map.entries())
      .sort((a, b) => a[1].startTime.localeCompare(b[1].startTime) || a[1].endTime.localeCompare(b[1].endTime))
      .map(([key, val]) => ({ key, ...val }));
  }, [mergedSchedules]);

  const slotMap = useMemo(() => {
    const map = new Map<string, MergedSlot[]>();
    for (const s of mergedSchedules) {
      const key = `${s.dayOfWeek}|${s.startTime}|${s.endTime}`;
      const list = map.get(key);
      if (list) list.push(s);
      else map.set(key, [s]);
    }
    return map;
  }, [mergedSchedules]);

  const activeDays = useMemo(() => {
    if (!mergedSchedules.length) return DAYS.slice(0, 5);
    const used = new Set(mergedSchedules.map((s) => s.dayOfWeek));
    return DAYS.filter((d) => d.day <= 5 || used.has(d.day));
  }, [mergedSchedules]);

  return (
    <AdminShell title="Teacher Timetable">
      <div className="space-y-6">
        {!selectedTeacher ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  className="w-full min-w-[260px] max-w-sm rounded-none border border-black/[0.08] bg-white px-3.5 py-2 text-sm text-[var(--hinthar-text)] shadow-sm outline-none focus:border-[var(--hinthar-navy)]"
                />
              </div>
            </div>

            {loading && teacherSummaries.length === 0 ? (
              <div className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-8 text-center text-sm text-[var(--hinthar-muted)] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                Loading teachers and schedules...
              </div>
            ) : (
              <div className="mx-auto grid max-w-3xl grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTeachers.map((item, idx) => (
                  <CoverCard
                    key={item.teacher.id}
                    cardKey={`teacher-timetable-${item.teacher.id}`}
                    title={item.name}
                    subtitle={item.subjects.slice(0, 3).join(", ") || item.teacher.teacherCode || "Faculty"}
                    footerText={`${item.cohorts.length} Classes · ${item.slotCount} Slots`}
                    defaultPreset={PRESETS[idx % PRESETS.length]}
                    onClick={() => setSelectedTeacherId(item.teacher.id)}
                  />
                ))}
                {filteredTeachers.length === 0 && (
                  <div className="col-span-full rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-8 text-center text-sm text-[var(--hinthar-muted)] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    No teachers matched your search.
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTeacherId(null)}
                  aria-label="Back to Teachers"
                  className="print:hidden inline-flex h-9 w-9 items-center justify-center rounded-none border border-black/[0.08] bg-white text-sm font-semibold text-[var(--hinthar-text)] shadow-sm transition hover:bg-black/[0.03]"
                >
                  &larr;
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold tracking-tight text-[var(--hinthar-text)]">
                    {selectedTeacher.name}
                  </h2>
                  <span className="rounded-full bg-[var(--hinthar-navy)]/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--hinthar-navy)]">
                    Master Timetable
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-[var(--hinthar-muted)]">
                  {mergedSchedules.length} Weekly Classes
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="print:hidden rounded-none border border-black/[0.08] bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--hinthar-text)] shadow-sm transition hover:bg-black/[0.03]"
                >
                  Print Timetable
                </button>
              </div>
            </div>

            {mergedSchedules.length === 0 ? (
              <div className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-8 text-center text-sm text-[var(--hinthar-muted)] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                No weekly schedule assigned for this teacher yet.
              </div>
            ) : (
              <div className="overflow-hidden rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)]">
                        <th className="w-28 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--hinthar-muted)]">
                          Day
                        </th>
                        {timeColumns.map((col) => (
                          <th
                            key={col.key}
                            className="min-w-[160px] border-l border-black/[0.06] px-3 py-3 text-center text-[11px] font-semibold text-[var(--hinthar-text)]"
                          >
                            <div>{formatTime12h(col.startTime)}</div>
                            <div className="font-normal text-[var(--hinthar-muted)]">{formatTime12h(col.endTime)}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06]">
                      {activeDays.map((d) => (
                        <tr key={d.day} className="align-top">
                          <td className="bg-[var(--hinthar-navy-light)]/50 px-4 py-3.5 text-xs font-semibold text-[var(--hinthar-text)]">
                            {d.label}
                          </td>
                          {timeColumns.map((col) => {
                            const items = slotMap.get(`${d.day}|${col.key}`) ?? [];
                            return (
                              <td
                                key={col.key}
                                className="border-l border-black/[0.06] p-2.5 text-xs"
                              >
                                {items.length === 0 ? (
                                  <div className="py-2 text-center text-[#AEAEB2]">—</div>
                                ) : (
                                  <div className="space-y-1.5">
                                    {items.map((item) => (
                                      <div
                                        key={item.key}
                                        className="rounded-none border border-[var(--hinthar-navy)]/15 bg-[var(--hinthar-navy)]/[0.05] px-2.5 py-2"
                                      >
                                        <div className="font-semibold text-[var(--hinthar-text)]">
                                          {item.subject}
                                        </div>
                                        <div className="mt-0.5 text-[11px] font-medium text-[var(--hinthar-navy)]">
                                          {item.cohortsLabel}
                                        </div>
                                        {item.room && (
                                          <div className="mt-0.5 text-[10px] text-[var(--hinthar-muted)]">
                                            {item.room}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
