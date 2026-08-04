"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface FunnelChartProps {
  data: { status: string; count: number }[];
}

const STATUS_ORDER = ["APPLIED", "IN_ASSESSMENT", "ASSESSED", "SHORTLISTED", "ON_HOLD", "REJECTED", "HIRED"];

export function FunnelChart({ data }: FunnelChartProps) {
  const chartData = STATUS_ORDER.map((status) => ({
    status: status.replaceAll("_", " "),
    count: data.find((d) => d.status === status)?.count ?? 0,
  })).filter((d) => d.count > 0);

  if (chartData.length === 0) return null;

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="status" tick={{ fontSize: 12, fill: "#6b7280" }} axisLine={{ stroke: "#e5e7eb" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#6b7280" }} axisLine={{ stroke: "#e5e7eb" }} />
          <Tooltip cursor={{ fill: "#f3f4f6" }} contentStyle={{ fontSize: 12, borderRadius: 6 }} />
          <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
