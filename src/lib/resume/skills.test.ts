import { describe, it, expect } from "vitest";
import { extractSkills } from "./skills";

describe("extractSkills", () => {
  it("finds known skills case-insensitively", () => {
    const text = "Experienced with javascript, React and Node.JS on AWS.";
    const skills = extractSkills(text);
    expect(skills).toContain("JavaScript");
    expect(skills).toContain("React");
    expect(skills).toContain("Node.js");
    expect(skills).toContain("AWS");
  });

  it("does not match substrings inside unrelated words", () => {
    // "Go" should not match inside "Google" or "Going"
    const text = "We are Going to Google Cloud next quarter.";
    const skills = extractSkills(text);
    expect(skills).not.toContain("Go");
  });

  it("deduplicates repeated mentions", () => {
    const text = "Python Python Python developer with Python experience.";
    const skills = extractSkills(text);
    expect(skills.filter((s) => s === "Python")).toHaveLength(1);
  });

  it("returns an empty array when nothing matches", () => {
    expect(extractSkills("Loves hiking and painting on weekends.")).toEqual([]);
  });
});
