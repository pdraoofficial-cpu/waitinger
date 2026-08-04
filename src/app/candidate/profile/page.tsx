"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet, apiPatch, apiUpload, ApiClientError } from "@/lib/api-client";

interface CandidateProfile {
  fullName: string;
  phone: string | null;
  college: string | null;
  university: string | null;
  degree: string | null;
  branch: string | null;
  gradYear: number | null;
  cgpa: number | null;
  experienceYears: number | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  resumeUrl: string | null;
  photoUrl: string | null;
  govIdUrl: string | null;
  addressLine: string | null;
  currentLocation: string | null;
  preferredRoleId: string | null;
  expectedSalary: number | null;
  joiningAvailability: string | null;
  declarationAccepted: boolean;
  consentAccepted: boolean;
}

interface RoleOption {
  id: string;
  title: string;
}

export default function CandidateProfilePage() {
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<CandidateProfile>("/api/candidate/profile").then(setProfile).catch(() => setError("Failed to load profile."));
    apiGet<RoleOption[]>("/api/roles").then(setRoles).catch(() => undefined);
  }, []);

  function set<K extends keyof CandidateProfile>(key: K, value: CandidateProfile[K]) {
    setProfile((p) => (p ? { ...p, [key]: value } : p));
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      // The API rejects `null` for optional fields (it expects them omitted,
      // not nulled) — the profile state uses `null` for "unset" since that's
      // what GET returns, so strip nulls/empty strings before sending.
      const payload = Object.fromEntries(
        Object.entries(profile).filter(([, value]) => value !== null && value !== "")
      );
      const updated = await apiPatch<CandidateProfile>("/api/candidate/profile", payload);
      setProfile(updated);
      setMessage("Profile saved.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  const UPLOAD_FIELD = {
    resume: "resumeUrl",
    photo: "photoUrl",
    "gov-id": "govIdUrl",
  } as const;

  async function onUpload(type: "resume" | "photo" | "gov-id", file: File) {
    setError(null);
    setMessage(null);
    const formData = new FormData();
    formData.append("type", type);
    formData.append("file", file);
    try {
      // Merge only the uploaded field's URL into local state — refetching
      // the whole profile here would clobber any unsaved edits still in
      // the form (e.g. the candidate typed their college, then uploaded a
      // resume, then hit Save: a full refetch would wipe the college field).
      const { url } = await apiUpload<{ url: string }>("/api/candidate/upload", formData);
      set(UPLOAD_FIELD[type], url);
      setMessage(`${type} uploaded.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Upload failed.");
    }
  }

  if (!profile) {
    return <p className="text-gray-500">Loading...</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Complete your profile</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-green-600">{message}</p>}

      <form onSubmit={onSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Personal details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" value={profile.fullName} onChange={(e) => set("fullName", e.target.value)} />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={profile.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="addressLine">Address</Label>
              <Input
                id="addressLine"
                value={profile.addressLine ?? ""}
                onChange={(e) => set("addressLine", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="currentLocation">Current location</Label>
              <Input
                id="currentLocation"
                value={profile.currentLocation ?? ""}
                onChange={(e) => set("currentLocation", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Education</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="college">College</Label>
              <Input id="college" value={profile.college ?? ""} onChange={(e) => set("college", e.target.value)} />
            </div>
            <div>
              <Label htmlFor="university">University</Label>
              <Input
                id="university"
                value={profile.university ?? ""}
                onChange={(e) => set("university", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="degree">Degree</Label>
              <Input id="degree" value={profile.degree ?? ""} onChange={(e) => set("degree", e.target.value)} />
            </div>
            <div>
              <Label htmlFor="branch">Branch</Label>
              <Input id="branch" value={profile.branch ?? ""} onChange={(e) => set("branch", e.target.value)} />
            </div>
            <div>
              <Label htmlFor="gradYear">Graduation year</Label>
              <Input
                id="gradYear"
                type="number"
                value={profile.gradYear ?? ""}
                onChange={(e) => set("gradYear", e.target.value ? Number(e.target.value) : null)}
              />
            </div>
            <div>
              <Label htmlFor="cgpa">CGPA</Label>
              <Input
                id="cgpa"
                type="number"
                step="0.01"
                value={profile.cgpa ?? ""}
                onChange={(e) => set("cgpa", e.target.value ? Number(e.target.value) : null)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Experience & links</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="experienceYears">Years of experience</Label>
              <Input
                id="experienceYears"
                type="number"
                step="0.5"
                value={profile.experienceYears ?? ""}
                onChange={(e) => set("experienceYears", e.target.value ? Number(e.target.value) : null)}
              />
            </div>
            <div>
              <Label htmlFor="preferredRoleId">Preferred role</Label>
              <select
                id="preferredRoleId"
                className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm"
                value={profile.preferredRoleId ?? ""}
                onChange={(e) => set("preferredRoleId", e.target.value || null)}
              >
                <option value="">Select a role</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="expectedSalary">Expected salary (annual)</Label>
              <Input
                id="expectedSalary"
                type="number"
                value={profile.expectedSalary ?? ""}
                onChange={(e) => set("expectedSalary", e.target.value ? Number(e.target.value) : null)}
              />
            </div>
            <div>
              <Label htmlFor="joiningAvailability">Joining availability</Label>
              <Input
                id="joiningAvailability"
                placeholder="Immediate, 30 days..."
                value={profile.joiningAvailability ?? ""}
                onChange={(e) => set("joiningAvailability", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="linkedinUrl">LinkedIn</Label>
              <Input
                id="linkedinUrl"
                value={profile.linkedinUrl ?? ""}
                onChange={(e) => set("linkedinUrl", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="githubUrl">GitHub</Label>
              <Input id="githubUrl" value={profile.githubUrl ?? ""} onChange={(e) => set("githubUrl", e.target.value)} />
            </div>
            <div>
              <Label htmlFor="portfolioUrl">Portfolio</Label>
              <Input
                id="portfolioUrl"
                value={profile.portfolioUrl ?? ""}
                onChange={(e) => set("portfolioUrl", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <UploadRow label="Resume (PDF/DOC)" url={profile.resumeUrl} onUpload={(f) => onUpload("resume", f)} />
            <UploadRow label="Passport photo (JPG/PNG)" url={profile.photoUrl} onUpload={(f) => onUpload("photo", f)} />
            <UploadRow
              label="Government ID (JPG/PNG/PDF)"
              url={profile.govIdUrl}
              onUpload={(f) => onUpload("gov-id", f)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Declaration & consent</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex items-start gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                className="mt-1"
                checked={profile.declarationAccepted}
                onChange={(e) => set("declarationAccepted", e.target.checked)}
              />
              I declare that the information provided is true and accurate to the best of my knowledge.
            </label>
            <label className="flex items-start gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                className="mt-1"
                checked={profile.consentAccepted}
                onChange={(e) => set("consentAccepted", e.target.checked)}
              />
              I consent to being assessed via AI-proctored testing and to my data being processed for
              recruitment purposes.
            </label>
          </CardContent>
        </Card>

        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save profile"}
        </Button>
      </form>
    </div>
  );
}

function UploadRow({
  label,
  url,
  onUpload,
}: {
  label: string;
  url: string | null;
  onUpload: (file: File) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-gray-700">{label}</p>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 hover:underline">
            View uploaded file
          </a>
        ) : (
          <p className="text-xs text-gray-400">Not uploaded</p>
        )}
      </div>
      <input
        type="file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
        }}
        className="text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
      />
    </div>
  );
}
