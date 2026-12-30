"use client";

import React from "react";
import type {
  CampusItem,
  ClassItem,
  LevelOption,
  MajorItem,
  ParentItem,
  SubjectItem,
} from "../../types";

export type StudentFormState = {
  uniqueCode: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  remark: string;
  dateOfBirth: string;
  enrollmentDate: string;
  guardianContact: string;
  parentId: string;
  campusId: string;
  examCandidateNumber: string;
  academicYear: string;
  className: string;
  levelId: string;
  majorId: string;
  courseIds: string[];
};

interface StudentFormProps {
  form: StudentFormState;
  parents: ParentItem[];
  campuses: CampusItem[];
  academicYears: { id: string; label: string }[];
  levels: LevelOption[];
  classes: ClassItem[];
  majors: MajorItem[];
  subjects: SubjectItem[];
  showAllOptions: boolean;
  isEditing: boolean;
  saving: boolean;
  inputClass: string;
  mutedTextClass: string;
  primaryBtnClass: string;
  onChange: React.Dispatch<React.SetStateAction<StudentFormState>>;
  onMajorChange: (majorId: string) => void;
  onToggleCourse: (courseId: string) => void;
  onToggleShowAllOptions: () => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function StudentForm({
  form,
  parents,
  campuses,
  academicYears,
  levels,
  classes,
  majors,
  subjects,
  showAllOptions,
  isEditing,
  saving,
  inputClass,
  mutedTextClass,
  primaryBtnClass,
  onChange,
  onMajorChange,
  onToggleCourse,
  onToggleShowAllOptions,
  onCancel,
  onSubmit,
}: StudentFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Student Name *
        </label>
        <input
          required
          value={form.name}
          onChange={(e) => onChange((prev) => ({ ...prev, name: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Student Code
        </label>
        <input
          value={form.uniqueCode}
          onChange={(e) => onChange((prev) => ({ ...prev, uniqueCode: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Email
        </label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => onChange((prev) => ({ ...prev, email: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Phone
        </label>
        <input
          value={form.phone}
          onChange={(e) => onChange((prev) => ({ ...prev, phone: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Address
        </label>
        <input
          value={form.address ?? ""}
          onChange={(e) => onChange((prev) => ({ ...prev, address: e.target.value }))}
          placeholder="Home address"
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Remark
        </label>
        <input
          value={form.remark ?? ""}
          onChange={(e) => onChange((prev) => ({ ...prev, remark: e.target.value }))}
          placeholder="General student remark"
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Date of Birth
        </label>
        <input
          value={form.dateOfBirth ?? ""}
          onChange={(e) => onChange((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Enrollment Date
        </label>
        <input
          value={form.enrollmentDate ?? ""}
          onChange={(e) => onChange((prev) => ({ ...prev, enrollmentDate: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Linked Guardian
        </label>
        <select
          value={form.parentId}
          onChange={(e) => {
            const pid = e.target.value;
            const matchedParent = parents.find((p) => p.id === pid);
            onChange((prev) => ({
              ...prev,
              parentId: pid,
              guardianContact: matchedParent?.phone || matchedParent?.name || prev.guardianContact,
            }));
          }}
          className={inputClass}
        >
          <option value="">-- Optional / Select Guardian --</option>
          {parents.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.parentCode}){p.phone ? ` · ${p.phone}` : ""}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Guardian Contact
        </label>
        <input
          value={form.guardianContact ?? ""}
          onChange={(e) => onChange((prev) => ({ ...prev, guardianContact: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Campus
        </label>
        <select
          value={form.campusId}
          onChange={(e) => onChange((prev) => ({ ...prev, campusId: e.target.value }))}
          className={inputClass}
        >
          <option value="">-- Select Campus --</option>
          {campuses.map((cmp) => (
            <option key={cmp.id} value={cmp.id}>
              {cmp.name} ({cmp.campusCode})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Exam Candidate Number (UCI)
        </label>
        <input
          value={form.examCandidateNumber ?? ""}
          onChange={(e) => onChange((prev) => ({ ...prev, examCandidateNumber: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Academic Year
        </label>
        <select
          value={form.academicYear}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              academicYear: e.target.value,
              className: "",
            }))
          }
          className={inputClass}
        >
          <option value="">-- Select Academic Year --</option>
          {academicYears.map((y) => (
            <option key={y.id} value={y.label}>
              {y.label}
            </option>
          ))}
          {form.academicYear && !academicYears.some((y) => y.label === form.academicYear) && (
            <option value={form.academicYear}>{form.academicYear}</option>
          )}
        </select>
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Level
        </label>
        <select
          value={form.levelId}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              levelId: e.target.value,
              className: "",
            }))
          }
          className={inputClass}
        >
          <option value="">-- Select Level --</option>
          {levels
            .filter((l) => Boolean(l.id))
            .map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
        </select>
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Class
        </label>
        <select
          value={form.className}
          onChange={(e) => onChange((prev) => ({ ...prev, className: e.target.value }))}
          className={inputClass}
        >
          <option value="">-- Select created class --</option>
          {classes
            .filter((c) => {
              const yr = (form.academicYear || "").trim().toLowerCase();
              if (yr) {
                const cYear = (c.academicYear?.label || "").toLowerCase();
                if (!cYear || (cYear !== yr && !cYear.includes(yr))) return false;
              }
              if (form.levelId) {
                const cLevelId = c.levelId || c.level?.id || "";
                if (cLevelId !== form.levelId) return false;
              }
              return true;
            })
            .map((c) => (
              <option key={c.id} value={c.title}>
                {c.title}
                {c.level?.title ? ` (${c.level.title})` : ""}
              </option>
            ))}
          {form.className && !classes.some((c) => c.title === form.className) && (
            <option value={form.className}>{form.className} (Custom)</option>
          )}
        </select>
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Major
        </label>
        <select
          value={form.majorId}
          onChange={(e) => onMajorChange(e.target.value)}
          className={inputClass}
        >
          <option value="">-- Optional / No Major --</option>
          {majors
            .filter((m) => {
              if (!form.levelId || showAllOptions) return true;
              if (m.id === form.majorId) return true;
              const mLevelId = m.levelId || m.level?.id || "";
              return !mLevelId || mLevelId === form.levelId;
            })
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} ({m.majorCode})
              </option>
            ))}
        </select>
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className={`block text-xs font-mono ${mutedTextClass}`}>
            Subjects
          </label>
          <div className="flex items-center gap-2">
            {form.levelId && (
              <button
                type="button"
                onClick={onToggleShowAllOptions}
                className="text-[11px] font-mono underline text-zinc-600 hover:text-zinc-900"
              >
                {showAllOptions ? "Filter by level" : "Show all levels"}
              </button>
            )}
            <span className={`text-[11px] font-mono ${mutedTextClass}`}>
              {form.courseIds.length} selected
            </span>
          </div>
        </div>
        {subjects.length === 0 ? (
          <div className="rounded-none border border-dashed border-zinc-300 px-3 py-2 text-xs text-zinc-500">
            No subjects created yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto rounded-none border border-zinc-200 p-2 bg-zinc-50">
            {subjects
              .filter((sub) => {
                if (!form.levelId || showAllOptions) return true;
                if (form.courseIds.includes(sub.id)) return true;
                const sLevelId = sub.levelId || sub.level?.id || "";
                return !sLevelId || sLevelId === form.levelId;
              })
              .map((sub) => {
                const checked = form.courseIds.includes(sub.id);
                const selectedMajor = majors.find((m) => m.id === form.majorId);
                const inMajor = Boolean(selectedMajor?.courses?.some((c) => c.id === sub.id));
                return (
                  <label
                    key={sub.id}
                    className={`flex items-center justify-between gap-1.5 rounded border px-2 py-1.5 text-xs cursor-pointer transition ${
                      checked
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCourse(sub.id)}
                        className="sr-only"
                      />
                      <span className="truncate font-medium">{sub.title}</span>
                    </span>
                    {inMajor && (
                      <span
                        className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-mono uppercase ${
                          checked ? "bg-white/20 text-white" : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        Major
                      </span>
                    )}
                  </label>
                );
              })}
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-none border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 hover:bg-zinc-100"
        >
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : isEditing ? "Save Student" : "+ Create Student"}
        </button>
      </div>
    </form>
  );
}
