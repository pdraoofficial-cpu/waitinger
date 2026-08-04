"use client";

import { useEffect, useState, use as usePromise } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet, apiPatch } from "@/lib/api-client";

interface SectionScore {
  category: string;
  correctCount: number;
  totalCount: number;
  rawScorePercent: number;
}

interface AIReport {
  overallScore: number;
  executiveSummary: string;
  recommendation: string;
  riskLevel: string;
  strengths: string[];
  weaknesses: string[];
}

interface Attempt {
  id: string;
  status: string;
  overallScore: number | null;
  assessment: { title: string };
  sectionScores: SectionScore[];
  aiReport: AIReport | null;
}

interface CandidateDetail {
  id: string;
  fullName: string;
  status: string;
  college: string | null;
  degree: string | null;
  currentLocation: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  resumeUrl: string | null;
  preferredRole: { title: string } | null;
  resumeData: {
    atsScore: number | null;
    aiSummary: string | null;
    skills: string[];
    strongAreas: string[];
    weakAreas: string[];
  } | null;
  attempts: Attempt[];
}

const STATUS_OPTIONS = ["APPLIED", "IN_ASSESSMENT", "ASSESSED", "SHORTLISTED", "ON_HOLD", "REJECTED", "HIRED"];

export default function CandidateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = usePromise(params);
  const [candidate, setCandidate] = useState<CandidateDetail | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    apiGet<CandidateDetail>(`/api/hr/candidates/${id}`).then(setCandidate).catch(() => undefined);
  }, [id]);

  async function updateStatus(status: string) {
    setUpdating(true);
    try {
      await apiPatch(`/api/hr/candidates/${id}/status`, { status });
      setCandidate((c) => (c ? { ...c, status } : c));
    } finally {
      setUpdating(false);
    }
  }

  if (!candidate) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{candidate.fullName}</h1>
          <p className="text-gray-600">
            {candidate.preferredRole?.title ?? "No preferred role"} · {candidate.currentLocation ?? "—"}
          </p>
        </div>
        <select
          className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm"
          value={candidate.status}
          disabled={updating}
          onChange={(e) => updateStatus(e.target.value)}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 text-sm">
          <p>
            <span className="text-gray-500">College:</span> {candidate.college ?? "—"}
          </p>
          <p>
            <span className="text-gray-500">Degree:</span> {candidate.degree ?? "—"}
          </p>
          <p>
            <span className="text-gray-500">LinkedIn:</span>{" "}
            {candidate.linkedinUrl ? (
              <a href={candidate.linkedinUrl} className="text-indigo-600 hover:underline" target="_blank" rel="noreferrer">
                Profile
              </a>
            ) : (
              "—"
            )}
          </p>
          <p>
            <span className="text-gray-500">GitHub:</span>{" "}
            {candidate.githubUrl ? (
              <a href={candidate.githubUrl} className="text-indigo-600 hover:underline" target="_blank" rel="noreferrer">
                Profile
              </a>
            ) : (
              "—"
            )}
          </p>
          <p>
            <span className="text-gray-500">Resume:</span>{" "}
            {candidate.resumeUrl ? (
              <a href={candidate.resumeUrl} className="text-indigo-600 hover:underline" target="_blank" rel="noreferrer">
                View file
              </a>
            ) : (
              "—"
            )}
          </p>
        </CardContent>
      </Card>

      {candidate.resumeData && (
        <Card>
          <CardHeader>
            <CardTitle>Resume analysis (ATS score: {candidate.resumeData.atsScore ?? "—"}/100)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-gray-600">{candidate.resumeData.aiSummary}</p>
            {candidate.resumeData.strongAreas.length > 0 && (
              <p className="text-green-700">Strong: {candidate.resumeData.strongAreas.join(", ")}</p>
            )}
            {candidate.resumeData.weakAreas.length > 0 && (
              <p className="text-amber-700">Weak: {candidate.resumeData.weakAreas.join(", ")}</p>
            )}
          </CardContent>
        </Card>
      )}

      {candidate.attempts.map((attempt) => (
        <Card key={attempt.id}>
          <CardHeader>
            <CardTitle>
              {attempt.assessment.title} — {attempt.status.replaceAll("_", " ")}
              {attempt.overallScore !== null && ` — ${attempt.overallScore}/100`}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {attempt.aiReport && (
              <>
                <p className="font-medium text-gray-800">
                  Recommendation: {attempt.aiReport.recommendation.replaceAll("_", " ")} · Risk:{" "}
                  {attempt.aiReport.riskLevel}
                </p>
                <p className="text-gray-600">{attempt.aiReport.executiveSummary}</p>
              </>
            )}
            {attempt.sectionScores.length > 0 && (
              <ul className="divide-y divide-gray-100">
                {attempt.sectionScores.map((s) => (
                  <li key={s.category} className="flex items-center justify-between py-1">
                    <span>{s.category.replaceAll("_", " ")}</span>
                    <span className="text-gray-500">
                      {s.correctCount}/{s.totalCount} — {s.rawScorePercent}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
