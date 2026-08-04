"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet, apiPost, ApiClientError } from "@/lib/api-client";

interface RoleRow {
  id: string;
  title: string;
  department: string | null;
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<RoleRow[] | null>(null);
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function refresh() {
    apiGet<RoleRow[]>("/api/roles").then(setRoles).catch(() => undefined);
  }

  useEffect(refresh, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiPost("/api/roles", { title, slug: slugify(title), department: department || undefined });
      setTitle("");
      setDepartment("");
      refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create role.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Roles</h1>

      <Card>
        <CardHeader>
          <CardTitle>Add a role</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="flex items-end gap-3">
            <div className="flex-1">
              <Label htmlFor="title">Title</Label>
              <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="flex-1">
              <Label htmlFor="department">Department</Label>
              <Input id="department" value={department} onChange={(e) => setDepartment(e.target.value)} />
            </div>
            <Button type="submit" disabled={saving}>
              Add role
            </Button>
          </form>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Existing roles</CardTitle>
        </CardHeader>
        <CardContent>
          {roles === null ? (
            <p className="text-gray-500">Loading...</p>
          ) : roles.length === 0 ? (
            <p className="text-gray-500">No roles yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {roles.map((r) => (
                <li key={r.id} className="py-2 text-sm">
                  <span className="font-medium text-gray-900">{r.title}</span>
                  {r.department && <span className="ml-2 text-gray-500">{r.department}</span>}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
