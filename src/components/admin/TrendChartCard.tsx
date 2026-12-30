"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendPoint {
  label: string;
  value: number;
}

export interface TrendChartData {
  title: string;
  subtitle: string;
  kind: "area" | "bar";
  color: string;
  unit?: string;
  points: TrendPoint[];
}

export function TrendChartCard({ data }: { data: TrendChartData }) {
  return (
    <div className="min-w-0 rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-sm space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-[var(--hinthar-text)]">{data.title}</h3>
        <p className="text-[11px] text-[var(--hinthar-muted)]">{data.subtitle}</p>
      </div>

      {data.points.length === 0 ? (
        <div className="flex h-44 items-center justify-center text-xs text-[var(--hinthar-muted)]">
          No trend data available for this term.
        </div>
      ) : (
        <div className="h-44 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            {data.kind === "area" ? (
              <AreaChart data={data.points} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--hinthar-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--hinthar-muted)" }} />
                <Tooltip
                  formatter={(v) => [`${v}${data.unit ?? ""}`, data.title]}
                  contentStyle={{ fontSize: 12, borderRadius: 10 }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={data.color}
                  fill={data.color}
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            ) : (
              <BarChart data={data.points} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--hinthar-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--hinthar-muted)" }} />
                <Tooltip
                  formatter={(v) => [`${v}${data.unit ?? ""}`, data.title]}
                  contentStyle={{ fontSize: 12, borderRadius: 10 }}
                />
                <Bar dataKey="value" fill={data.color} radius={[6, 6, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
