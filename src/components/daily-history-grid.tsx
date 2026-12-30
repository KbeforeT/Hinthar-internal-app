"use client";

import React, { useState } from 'react';
import { CoverCard, type CoverPresetId } from '@/components/CoverCard';

const COHORT_PRESETS: CoverPresetId[] = [
  'sky-plaid',
  'slate-circles',
  'cobalt-pixels',
  'amber-hex',
  'ochre-triangles',
  'cool-facets',
];

interface StudentRecord {
  code: string;
  name: string;
  status: 'ARRIVED' | 'LEAVE' | 'FROZEN' | 'MISSING';
  time: string;
}

interface CohortHistory {
  id: string;
  name: string;
  students: StudentRecord[];
}

interface DailyHistoryItem {
  date: string;
  savedAt: string;
  arrived: number;
  leave: number;
  frozen: number;
  missing: number;
  cohorts: CohortHistory[];
}

export default function DailyHistoryGrid({ historyList }: { historyList: DailyHistoryItem[] }) {
  const [selectedDateIndex, setSelectedDateIndex] = useState<number>(0);
  const [selectedCohort, setSelectedCohort] = useState<CohortHistory | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  if (!historyList || historyList.length === 0) {
    return (
      <div className="rounded-none border border-gray-200 bg-white p-8 text-center font-mono text-xs text-gray-500">
        NO DAILY HISTORY RECORDS FOUND.
      </div>
    );
  }

  const activeDay = historyList[selectedDateIndex] || historyList[0];

  const handleSelectDate = (idx: number) => {
    setSelectedDateIndex(idx);
    setSelectedCohort(null);
  };

  return (
    <div className="flex min-h-[540px] rounded-none border border-gray-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] overflow-hidden">
      {/* LEFT SIDEBAR: Vertical Divider Spine + Date List */}
      <div
        className={`border-r border-gray-200 bg-gray-50/50 transition-all duration-200 flex flex-col ${
          sidebarOpen ? 'w-64' : 'w-14'
        }`}
      >
        {/* Top Hamburger / Sidebar Toggle Icon (Matches top-left 3-bar icon in sketch) */}
        <div className="flex items-center justify-between border-b border-gray-200 p-3.5">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Toggle History Dates"
            className="flex h-8 w-8 items-center justify-center rounded-none border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          {sidebarOpen && (
            <span className="font-mono text-[11px] font-semibold tracking-wider text-gray-500 uppercase">
              SAVED DATES ({historyList.length})
            </span>
          )}
        </div>

        {/* Date List Items */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {historyList.map((item, idx) => {
            const isSelected = idx === selectedDateIndex;
            return (
              <button
                key={item.date}
                onClick={() => handleSelectDate(idx)}
                className={`w-full text-left transition-colors ${
                  sidebarOpen ? 'px-4 py-3.5' : 'py-3.5 flex justify-center'
                } ${
                  isSelected
                    ? 'bg-gray-900 text-white'
                    : 'hover:bg-gray-100 text-gray-800'
                }`}
              >
                {sidebarOpen ? (
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold">{item.date}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          isSelected
                            ? 'bg-gray-800 text-gray-300'
                            : 'bg-gray-200/70 text-gray-600'
                        }`}
                      >
                        {item.cohorts.length}C
                      </span>
                    </div>
                    <p
                      className={`mt-1 font-mono text-[11px] ${
                        isSelected ? 'text-gray-400' : 'text-gray-500'
                      }`}
                    >
                      {item.savedAt}
                    </p>
                  </div>
                ) : (
                  <span className="font-mono text-xs font-bold">
                    {item.date.slice(-2)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT MAIN PANEL: Selected Date Header + Horizontal Cohort Boxes */}
      <div className="flex-1 p-6 bg-white">
        {/* Top Date Summary Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-gray-900">
                {activeDay.date}
              </h2>
              <span className="rounded border border-gray-200 bg-gray-50 px-2 py-0.5 font-mono text-xs text-gray-600">
                {activeDay.cohorts.length} Class(es)
              </span>
            </div>
            <p className="mt-0.5 font-mono text-xs text-gray-500">
              Saved at {activeDay.savedAt}
            </p>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs font-semibold">
            <span className="text-emerald-600">Arrived: {activeDay.arrived}</span>
            <span className="text-amber-500">Leave: {activeDay.leave}</span>
            <span className="text-sky-500">Frozen: {activeDay.frozen}</span>
            <span className="text-rose-600">Missing: {activeDay.missing}</span>
          </div>
        </div>

        {/* MAIN CONTAINER RECTANGLE HOLDING THE COHORT BOXES */}
        {!selectedCohort ? (
          <div className="rounded-none border border-gray-200 bg-gray-50/40 p-5">

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-w-3xl mx-auto">
              {activeDay.cohorts.map((cohort, idx) => {
                const arrivedCount = cohort.students.filter((s) => s.status === 'ARRIVED').length;
                const missingCount = cohort.students.filter((s) => s.status === 'MISSING').length;

                return (
                  <CoverCard
                    key={cohort.id}
                    cardKey={`admin:history:cohort:${cohort.name}`}
                    title={cohort.name}
                    subtitle={`${cohort.students.length} Students`}
                    footerText={`Arrived: ${arrivedCount} · Missing: ${missingCount}`}
                    defaultPreset={COHORT_PRESETS[idx % COHORT_PRESETS.length]}
                    onClick={() => setSelectedCohort(cohort)}
                  />
                );
              })}
            </div>
          </div>
        ) : (
          /* STUDENT LIST FOR CLICKED COHORT BOX */
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-none border border-gray-200 bg-gray-50 p-3.5">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedCohort(null)}
                  aria-label="Back"
                  title="Back"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-gray-200 bg-white font-mono text-sm font-semibold text-gray-800 hover:bg-gray-100"
                >
                  &larr;
                </button>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-900 font-mono text-xs font-bold text-white">
                    {selectedCohort.name.slice(0, 3).toUpperCase()}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      CLASS: {selectedCohort.name} ({selectedCohort.students.length})
                    </h3>
                  </div>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold text-emerald-600">
                Arrived: {selectedCohort.students.filter((s) => s.status === 'ARRIVED').length}
              </span>
            </div>

            <div className="overflow-hidden rounded-none border border-gray-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 font-mono text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-3">CODE</th>
                    <th className="px-4 py-3">STUDENT NAME</th>
                    <th className="px-4 py-3">RECORDED STATUS</th>
                    <th className="px-4 py-3">TIME</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-mono text-xs">
                  {selectedCohort.students.map((student) => (
                    <tr key={student.code} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{student.code}</td>
                      <td className="px-4 py-3 font-sans text-sm text-gray-900">{student.name}</td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            student.status === 'ARRIVED'
                              ? 'text-emerald-600 font-semibold'
                              : student.status === 'MISSING'
                              ? 'text-rose-600 font-semibold'
                              : student.status === 'FROZEN'
                              ? 'text-sky-600 font-semibold'
                              : 'text-amber-600 font-semibold'
                          }
                        >
                          {student.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{student.time || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
