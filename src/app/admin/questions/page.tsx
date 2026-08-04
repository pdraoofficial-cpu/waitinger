"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet, apiPost, ApiClientError } from "@/lib/api-client";

const CATEGORIES = [
  "APTITUDE",
  "LOGICAL_REASONING",
  "VERBAL_ABILITY",
  "TECHNICAL",
  "CODING",
  "BEHAVIOUR",
  "LOYALTY",
  "INTEGRITY",
  "EMOTIONAL_INTELLIGENCE",
  "PERSONALITY",
  "CULTURAL_FIT",
  "COMMUNICATION",
];
const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];

interface RoleOption {
  id: string;
  title: string;
}

interface QuestionRow {
  id: string;
  category: string;
  difficulty: string;
  text: string;
  isActive: boolean;
}

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<QuestionRow[] | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [category, setCategory] = useState("APTITUDE");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [roleId, setRoleId] = useState("");
  const [text, setText] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function refresh() {
    apiGet<QuestionRow[]>("/api/admin/questions").then(setQuestions).catch(() => undefined);
  }

  useEffect(() => {
    refresh();
    apiGet<RoleOption[]>("/api/roles").then(setRoles).catch(() => undefined);
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const optionObjs = options
        .map((text, i) => ({ id: String.fromCharCode(97 + i), text }))
        .filter((o) => o.text.trim().length > 0);
      if (optionObjs.length < 2) {
        setError("Provide at least 2 options.");
        setSaving(false);
        return;
      }
      await apiPost("/api/admin/questions", {
        category,
        difficulty,
        roleId: roleId || undefined,
        text,
        options: optionObjs,
        correctOptionId: optionObjs[correctIndex]?.id ?? optionObjs[0].id,
        tags: [],
      });
      setText("");
      setOptions(["", "", "", ""]);
      setCorrectIndex(0);
      refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create question.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Question bank</h1>

      <Card>
        <CardHeader>
          <CardTitle>Add a question</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="difficulty">Difficulty</Label>
                <select
                  id="difficulty"
                  className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="roleId">Role (optional — blank = global bank)</Label>
                <select
                  id="roleId"
                  className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm"
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                >
                  <option value="">Global (any role)</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="text">Question text</Label>
              <textarea
                id="text"
                required
                rows={2}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Options (mark the correct one)</Label>
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct"
                    checked={correctIndex === i}
                    onChange={() => setCorrectIndex(i)}
                  />
                  <Input
                    value={opt}
                    onChange={(e) => {
                      const next = [...options];
                      next[i] = e.target.value;
                      setOptions(next);
                    }}
                    placeholder={`Option ${i + 1}`}
                  />
                </div>
              ))}
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={saving}>
              Add question
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Existing questions ({questions?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {questions === null ? (
            <p className="text-gray-500">Loading...</p>
          ) : questions.length === 0 ? (
            <p className="text-gray-500">No questions yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {questions.map((q) => (
                <li key={q.id} className="py-2 text-sm">
                  <span className="mr-2 rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                    {q.category.replaceAll("_", " ")}
                  </span>
                  <span className="mr-2 rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{q.difficulty}</span>
                  {q.text}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
