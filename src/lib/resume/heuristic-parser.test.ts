import { describe, it, expect } from "vitest";
import { parseResumeHeuristically } from "./heuristic-parser";

const SAMPLE_RESUME = `Jane Doe
jane.doe@example.com | +91 9876543210

Education
B.Tech Computer Science, ABC Institute of Technology, 2022

Experience
Software Engineer at TechCorp, 2022 - Present
Built REST APIs using Node.js, Express, and PostgreSQL.

Skills
JavaScript, TypeScript, React, Node.js, PostgreSQL, Docker, Git, AWS

Certifications
AWS Certified Cloud Practitioner`;

describe("parseResumeHeuristically", () => {
  it("extracts skills mentioned in the resume", () => {
    const result = parseResumeHeuristically(SAMPLE_RESUME);
    expect(result.skills).toContain("JavaScript");
    expect(result.skills).toContain("React");
    expect(result.skills).toContain("PostgreSQL");
  });

  it("finds an education entry with a degree and year", () => {
    const result = parseResumeHeuristically(SAMPLE_RESUME);
    expect(result.education.length).toBeGreaterThan(0);
    expect(result.education[0].degree).toBe("B.TECH");
    expect(result.education[0].endYear).toBe("2022");
  });

  it("computes a higher ATS score for a complete resume than a sparse one", () => {
    const complete = parseResumeHeuristically(SAMPLE_RESUME);
    const sparse = parseResumeHeuristically("Just a name, nothing else.");
    expect(complete.atsScore).toBeGreaterThan(sparse.atsScore);
  });

  it("flags missing contact email as a weak area when absent", () => {
    const withoutEmail = parseResumeHeuristically("Skilled in Python and SQL, no contact info here.");
    expect(withoutEmail.weakAreas).toContain("Missing contact email");
  });

  it("does not flag missing email when one is present", () => {
    const result = parseResumeHeuristically(SAMPLE_RESUME);
    expect(result.weakAreas).not.toContain("Missing contact email");
  });
});
