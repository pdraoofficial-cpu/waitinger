"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet, apiPost, ApiClientError } from "@/lib/api-client";

interface AvailableAssessment {
  id: string;
  title: string;
  description: string | null;
  durationMinutes: number;
  role: { title: string };
}

export default function AvailableAssessmentsPage() {
  const router = useRouter();
  const [assessments, setAssessments] = useState<AvailableAssessment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  useEffect(() => {
    apiGet<AvailableAssessment[]>("/api/candidate/assessments")
      .then(setAssessments)
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Failed to load assessments."));
  }, []);

  async function start(assessmentId: string) {
    setStartingId(assessmentId);
    setError(null);
    try {
      const { id } = await apiPost<{ id: string }>("/api/candidate/attempts", { assessmentId });
      router.push(`/candidate/assessments/${id}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to start assessment.");
      setStartingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Available assessments</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {assessments === null ? (
        <p className="text-gray-500">Loading...</p>
      ) : assessments.length === 0 ? (
        <p className="text-gray-500">No assessments are currently available for your profile.</p>
      ) : (
        <div className="space-y-4">
          {assessments.map((a) => (
            <Card key={a.id}>
              <CardHeader>
                <CardTitle>{a.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{a.role.title}</p>
                  <p className="text-sm text-gray-500">{a.durationMinutes} minutes</p>
                  {a.description && <p className="mt-2 text-sm text-gray-600">{a.description}</p>}
                </div>
                <Button onClick={() => start(a.id)} disabled={startingId === a.id}>
                  {startingId === a.id ? "Starting..." : "Start"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
