import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const PROFILE_FIELDS = [
  "college",
  "degree",
  "currentLocation",
  "resumeUrl",
  "preferredRoleId",
  "declarationAccepted",
  "consentAccepted",
] as const;

export default async function CandidateDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const candidate = await db.candidate.findUnique({
    where: { userId: user.id },
    include: { resumeData: true, attempts: { include: { assessment: true } } },
  });
  if (!candidate) redirect("/login");

  const filled = PROFILE_FIELDS.filter((f) => Boolean(candidate[f])).length;
  const completion = Math.round((filled / PROFILE_FIELDS.length) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome, {candidate.fullName}</h1>
        <p className="mt-1 text-gray-600">
          Status: <span className="font-medium">{candidate.status.replaceAll("_", " ")}</span>
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile completion — {completion}%</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 h-2 w-full rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${completion}%` }} />
          </div>
          {completion < 100 ? (
            <>
              <p className="mb-4 text-sm text-gray-600">
                Complete your profile and upload your resume to become eligible for assessments.
              </p>
              <Link href="/candidate/profile">
                <Button>Complete profile</Button>
              </Link>
            </>
          ) : (
            <p className="text-sm text-green-700">Your profile is complete.</p>
          )}
        </CardContent>
      </Card>

      {candidate.resumeData && (
        <Card>
          <CardHeader>
            <CardTitle>Resume analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-700">
              ATS score: <span className="font-semibold">{candidate.resumeData.atsScore ?? "—"}/100</span>
            </p>
            <p className="text-sm text-gray-600">{candidate.resumeData.aiSummary}</p>
            {candidate.resumeData.skills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {candidate.resumeData.skills.map((skill) => (
                  <span key={skill} className="rounded-full bg-indigo-50 px-3 py-1 text-xs text-indigo-700">
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Assessments</CardTitle>
          <Link href="/candidate/assessments">
            <Button size="sm" variant="secondary">
              Browse available assessments
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {candidate.attempts.length === 0 ? (
            <p className="text-sm text-gray-500">No assessments started yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {candidate.attempts.map((attempt) => (
                <li key={attempt.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium text-gray-900">{attempt.assessment.title}</p>
                    <p className="text-sm text-gray-500">{attempt.status.replaceAll("_", " ")}</p>
                  </div>
                  <Link href={`/candidate/assessments/${attempt.id}`}>
                    <Button size="sm" variant="secondary">
                      {attempt.status === "SUBMITTED" ? "View result" : "Continue"}
                    </Button>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
