import { describe, it, expect } from "vitest";
import { recommendationFor, riskLevelFor } from "./generate-report";

describe("recommendationFor", () => {
  it("returns STRONG_HIRE at or above 80", () => {
    expect(recommendationFor(80)).toBe("STRONG_HIRE");
    expect(recommendationFor(95)).toBe("STRONG_HIRE");
  });

  it("returns HIRE between 65 and 79.99", () => {
    expect(recommendationFor(65)).toBe("HIRE");
    expect(recommendationFor(79.9)).toBe("HIRE");
  });

  it("returns HOLD between 50 and 64.99", () => {
    expect(recommendationFor(50)).toBe("HOLD");
    expect(recommendationFor(64.9)).toBe("HOLD");
  });

  it("returns REJECT below 50", () => {
    expect(recommendationFor(49.9)).toBe("REJECT");
    expect(recommendationFor(0)).toBe("REJECT");
  });
});

describe("riskLevelFor", () => {
  it("is HIGH when tab switches are excessive regardless of score", () => {
    expect(riskLevelFor(95, 5)).toBe("HIGH");
  });

  it("is HIGH when score is very low even with no tab switches", () => {
    expect(riskLevelFor(39, 0)).toBe("HIGH");
  });

  it("is MEDIUM for moderate tab switching or mid scores", () => {
    expect(riskLevelFor(95, 2)).toBe("MEDIUM");
    expect(riskLevelFor(55, 0)).toBe("MEDIUM");
  });

  it("is LOW for clean attempts with a good score", () => {
    expect(riskLevelFor(85, 0)).toBe("LOW");
  });
});
