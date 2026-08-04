import { describe, it, expect } from "vitest";
import { generateOtpCode, hashOtpCode, otpExpiryDate } from "./otp";
import { OTP_LENGTH, OTP_TTL_MINUTES } from "./constants";

describe("generateOtpCode", () => {
  it("produces a numeric code of the configured length", () => {
    const code = generateOtpCode();
    expect(code).toMatch(new RegExp(`^\\d{${OTP_LENGTH}}$`));
  });

  it("produces varying codes across calls", () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateOtpCode()));
    expect(codes.size).toBeGreaterThan(1);
  });
});

describe("hashOtpCode", () => {
  it("is deterministic for the same input", () => {
    expect(hashOtpCode("123456")).toBe(hashOtpCode("123456"));
  });

  it("differs for different inputs", () => {
    expect(hashOtpCode("123456")).not.toBe(hashOtpCode("654321"));
  });

  it("never returns the raw code", () => {
    expect(hashOtpCode("123456")).not.toBe("123456");
  });
});

describe("otpExpiryDate", () => {
  it("expires roughly OTP_TTL_MINUTES from now", () => {
    const expiry = otpExpiryDate();
    const diffMinutes = (expiry.getTime() - Date.now()) / 60000;
    expect(diffMinutes).toBeGreaterThan(OTP_TTL_MINUTES - 1);
    expect(diffMinutes).toBeLessThanOrEqual(OTP_TTL_MINUTES);
  });
});
