"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet, apiPost, apiPut, ApiClientError } from "@/lib/api-client";

interface QuestionOption {
  id: string;
  text: string;
}

interface AttemptQuestion {
  attemptQuestionId: string;
  questionId: string;
  text: string;
  options: QuestionOption[];
  category: string;
  difficulty: string;
  selectedOptionId: string | null;
}

interface SectionScore {
  category: string;
  correctCount: number;
  totalCount: number;
  rawScorePercent: number;
  weightedScore: number;
}

interface AIReport {
  overallScore: number;
  executiveSummary: string;
  recommendation: string;
  strengths: string[];
  weaknesses: string[];
}

interface AttemptDetail {
  id: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED" | "EXPIRED" | "TERMINATED";
  startedAt: string | null;
  expiresAt: string | null;
  overallScore: number | null;
  assessment: { title: string; durationMinutes: number };
  questions: AttemptQuestion[];
  sectionScores: SectionScore[] | null;
  aiReport: AIReport | null;
}

function formatCategory(category: string): string {
  return category
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export default function AttemptPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [attempt, setAttempt] = useState<AttemptDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const data = await apiGet<AttemptDetail>(`/api/candidate/attempts/${params.id}`);
      setAttempt(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load assessment.");
    }
  }, [params.id]);

  useEffect(() => {
    // Fetch-on-mount: `load` is async, so its setState calls are not
    // synchronous within the effect body itself.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      await apiPost(`/api/candidate/attempts/${params.id}/submit`);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to submit.");
      submittedRef.current = false;
    } finally {
      setSubmitting(false);
    }
  }, [params.id, load]);

  useEffect(() => {
    if (!attempt || attempt.status !== "IN_PROGRESS" || !attempt.expiresAt) return;
    const expiresAt = new Date(attempt.expiresAt).getTime();
    const tick = () => {
      const remaining = expiresAt - Date.now();
      setRemainingMs(remaining);
      if (remaining <= 0) submit();
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [attempt, submit]);

  async function onAnswer(questionId: string, optionId: string) {
    if (!attempt) return;
    setAttempt({
      ...attempt,
      questions: attempt.questions.map((q) =>
        q.questionId === questionId ? { ...q, selectedOptionId: optionId } : q
      ),
    });
    try {
      await apiPut(`/api/candidate/attempts/${params.id}/answers/${questionId}`, {
        selectedOptionId: optionId,
      });
    } catch {
      setError("Failed to save your last answer. Please check your connection.");
    }
  }

  if (error && !attempt) return <p className="text-sm text-red-600">{error}</p>;
  if (!attempt) return <p className="text-gray-500">Loading...</p>;

  if (attempt.status === "SUBMITTED" || attempt.status === "EXPIRED") {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">{attempt.assessment.title} — Result</h1>
        <Card>
          <CardHeader>
            <CardTitle>Overall score: {attempt.overallScore}/100</CardTitle>
          </CardHeader>
          {attempt.aiReport && (
            <CardContent className="space-y-3">
              <p className="text-sm font-medium text-gray-700">
                Recommendation: {attempt.aiReport.recommendation.replaceAll("_", " ")}
              </p>
              <p className="text-sm text-gray-600">{attempt.aiReport.executiveSummary}</p>
              {attempt.aiReport.strengths.length > 0 && (
                <p className="text-sm text-green-700">Strengths: {attempt.aiReport.strengths.join(", ")}</p>
              )}
              {attempt.aiReport.weaknesses.length > 0 && (
                <p className="text-sm text-amber-700">Areas to improve: {attempt.aiReport.weaknesses.join(", ")}</p>
              )}
            </CardContent>
          )}
        </Card>
        {attempt.sectionScores && (
          <Card>
            <CardHeader>
              <CardTitle>Section breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-gray-100">
                {attempt.sectionScores.map((s) => (
                  <li key={s.category} className="flex items-center justify-between py-2 text-sm">
                    <span>{formatCategory(s.category)}</span>
                    <span className="text-gray-600">
                      {s.correctCount}/{s.totalCount} correct — {s.rawScorePercent}%
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
        <Button variant="secondary" onClick={() => router.push("/candidate")}>
          Back to dashboard
        </Button>
      </div>
    );
  }

  const grouped = attempt.questions.reduce<Record<string, AttemptQuestion[]>>((acc, q) => {
    (acc[q.category] ??= []).push(q);
    return acc;
  }, {});
  const answeredCount = attempt.questions.filter((q) => q.selectedOptionId).length;

  return (
    <div className="space-y-6 pb-24">
      <div className="sticky top-0 z-10 -mx-6 flex items-center justify-between border-b border-gray-200 bg-gray-50/95 px-6 py-4 backdrop-blur">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{attempt.assessment.title}</h1>
          <p className="text-sm text-gray-500">
            {answeredCount}/{attempt.questions.length} answered
          </p>
        </div>
        <div className="flex items-center gap-4">
          {remainingMs !== null && (
            <span className={`font-mono text-lg ${remainingMs < 60000 ? "text-red-600" : "text-gray-900"}`}>
              {formatDuration(remainingMs)}
            </span>
          )}
          <Button onClick={submit} disabled={submitting}>
            {submitting ? "Submitting..." : "Submit assessment"}
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {Object.entries(grouped).map(([category, questions]) => (
        <Card key={category}>
          <CardHeader>
            <CardTitle>{formatCategory(category)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {questions.map((q, idx) => (
              <div key={q.questionId} className="border-t border-gray-100 pt-4 first:border-0 first:pt-0">
                <p className="mb-3 font-medium text-gray-900">
                  {idx + 1}. {q.text}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt) => (
                    <label
                      key={opt.id}
                      className="flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50"
                    >
                      <input
                        type="radio"
                        name={q.questionId}
                        checked={q.selectedOptionId === opt.id}
                        onChange={() => onAnswer(q.questionId, opt.id)}
                      />
                      {opt.text}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
