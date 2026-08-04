"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet, apiPost, ApiClientError } from "@/lib/api-client";

const CATEGORIES = ["APTITUDE", "LOGICAL_REASONING", "VERBAL_ABILITY", "TECHNICAL", "CODING"];

interface RoleOption {
  id: string;
  title: string;
}

interface SectionDraft {
  category: string;
  questionCount: number;
  weightPercent: number;
}

interface AssessmentRow {
  id: string;
  title: string;
  durationMinutes: number;
  isActive: boolean;
  role: { title: string };
  sections: { category: string; questionCount: number; weightPercent: number }[];
  _count: { attempts: number };
}

export default function AdminAssessmentsPage() {
  const [assessments, setAssessments] = useState<AssessmentRow[] | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [roleId, setRoleId] = useState("");
  const [title, setTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [sections, setSections] = useState<SectionDraft[]>([{ category: "APTITUDE", questionCount: 5, weightPercent: 50 }]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function refresh() {
    apiGet<AssessmentRow[]>("/api/admin/assessments").then(setAssessments).catch(() => undefined);
  }

  useEffect(() => {
    refresh();
    apiGet<RoleOption[]>("/api/roles").then((rs) => {
      setRoles(rs);
      if (rs[0]) setRoleId(rs[0].id);
    });
  }, []);

  function updateSection(index: number, patch: Partial<SectionDraft>) {
    setSections((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiPost("/api/admin/assessments", {
        roleId,
        title,
        durationMinutes,
        sections: sections.map((s, i) => ({ ...s, order: i })),
      });
      setTitle("");
      setSections([{ category: "APTITUDE", questionCount: 5, weightPercent: 50 }]);
      refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create assessment.");
    } finally {
      setSaving(false);
    }
  }

  const totalWeight = sections.reduce((sum, s) => sum + Number(s.weightPercent || 0), 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Assessments</h1>

      <Card>
        <CardHeader>
          <CardTitle>Create an assessment</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="roleId">Role</Label>
                <select
                  id="roleId"
                  className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm"
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="durationMinutes">Duration (minutes)</Label>
                <Input
                  id="durationMinutes"
                  type="number"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Sections (weights must total ≤ 100%, currently {totalWeight}%)</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setSections((prev) => [...prev, { category: "TECHNICAL", questionCount: 5, weightPercent: 10 }])}
                >
                  Add section
                </Button>
              </div>
              {sections.map((s, i) => (
                <div key={i} className="grid grid-cols-4 items-end gap-2 rounded-md border border-gray-200 p-3">
                  <div>
                    <Label>Category</Label>
                    <select
                      className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm"
                      value={s.category}
                      onChange={(e) => updateSection(i, { category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Question count</Label>
                    <Input
                      type="number"
                      value={s.questionCount}
                      onChange={(e) => updateSection(i, { questionCount: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label>Weight %</Label>
                    <Input
                      type="number"
                      value={s.weightPercent}
                      onChange={(e) => updateSection(i, { weightPercent: Number(e.target.value) })}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setSections((prev) => prev.filter((_, idx) => idx !== i))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={saving || !roleId}>
              Create assessment
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Existing assessments</CardTitle>
        </CardHeader>
        <CardContent>
          {assessments === null ? (
            <p className="text-gray-500">Loading...</p>
          ) : assessments.length === 0 ? (
            <p className="text-gray-500">No assessments yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {assessments.map((a) => (
                <li key={a.id} className="py-3 text-sm">
                  <p className="font-medium text-gray-900">
                    {a.title} — {a.role.title}
                  </p>
                  <p className="text-gray-500">
                    {a.durationMinutes} min · {a.sections.length} sections · {a._count.attempts} attempts ·{" "}
                    {a.isActive ? "Active" : "Inactive"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
