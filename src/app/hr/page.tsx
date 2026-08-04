"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FunnelChart } from "@/components/funnel-chart";
import { apiGet } from "@/lib/api-client";

interface Stats {
  totalCandidates: number;
  statusCounts: { status: string; count: number }[];
  roleCounts: { roleTitle: string; count: number }[];
  averageScore: number | null;
}

interface CandidateRow {
  id: string;
  fullName: string;
  status: string;
  preferredRole: { title: string } | null;
  resumeData: { atsScore: number | null } | null;
  attempts: { id: string; status: string; overallScore: number | null }[];
}

const STATUS_OPTIONS = ["APPLIED", "IN_ASSESSMENT", "ASSESSED", "SHORTLISTED", "ON_HOLD", "REJECTED", "HIRED"];

export default function HRDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [candidates, setCandidates] = useState<CandidateRow[] | null>(null);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    apiGet<Stats>("/api/hr/stats").then(setStats).catch(() => undefined);
  }, []);

  useEffect(() => {
    const qs = statusFilter ? `?status=${statusFilter}` : "";
    apiGet<CandidateRow[]>(`/api/hr/candidates${qs}`).then(setCandidates).catch(() => undefined);
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Recruitment overview</h1>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download from an API route, not a page navigation */}
        <a href="/api/hr/candidates/export">
          <Button variant="secondary">Export CSV</Button>
        </a>
      </div>

      {stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="py-5">
              <p className="text-sm text-gray-500">Total candidates</p>
              <p className="mt-1 text-3xl font-bold text-gray-900">{stats.totalCandidates}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-5">
              <p className="text-sm text-gray-500">Average assessment score</p>
              <p className="mt-1 text-3xl font-bold text-gray-900">
                {stats.averageScore !== null ? Math.round(stats.averageScore) : "—"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-5">
              <p className="text-sm text-gray-500">Shortlisted</p>
              <p className="mt-1 text-3xl font-bold text-gray-900">
                {stats.statusCounts.find((s) => s.status === "SHORTLISTED")?.count ?? 0}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {stats && stats.statusCounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Hiring funnel</CardTitle>
          </CardHeader>
          <CardContent>
            <FunnelChart data={stats.statusCounts} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Candidates</CardTitle>
          <select
            className="h-9 rounded-md border border-gray-300 bg-white px-2 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </CardHeader>
        <CardContent>
          {candidates === null ? (
            <p className="text-gray-500">Loading...</p>
          ) : candidates.length === 0 ? (
            <p className="text-gray-500">No candidates found.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="py-2">Name</th>
                  <th className="py-2">Role</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">ATS score</th>
                  <th className="py-2">Latest attempt score</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {candidates.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 font-medium text-gray-900">{c.fullName}</td>
                    <td className="py-2 text-gray-600">{c.preferredRole?.title ?? "—"}</td>
                    <td className="py-2 text-gray-600">{c.status.replaceAll("_", " ")}</td>
                    <td className="py-2 text-gray-600">{c.resumeData?.atsScore ?? "—"}</td>
                    <td className="py-2 text-gray-600">{c.attempts[0]?.overallScore ?? "—"}</td>
                    <td className="py-2 text-right">
                      <Link href={`/hr/candidates/${c.id}`} className="text-indigo-600 hover:underline">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
