// Rules behind sign-up, log-in and password reset (roadmap A2).
import { describe, expect, it } from "vitest";
import { RESET_SENT, codeProblem, emailProblem, newPasswordProblem, normaliseCode, normaliseEmail, passwordProblem, RESET_CODE_TTL_S, RESET_RESEND_S, clock, rejectedCodeMessage, retryAfterS, secondsLeft } from "@/lib/authRules";

describe("auth rules", () => {
  it("normalises emails and codes the way people type them", () => {
    expect(normaliseEmail("  Ali.Khan@Gmail.COM ")).toBe("ali.khan@gmail.com");
    expect(normaliseCode("123 456")).toBe("123456");
    expect(normaliseCode("123-456-78")).toBe("12345678");
  });

  it("accepts 6 to 8 digit codes only", () => {
    expect(codeProblem("123456")).toBeNull();
    expect(codeProblem("12345678")).toBeNull();
    expect(codeProblem("12345")).not.toBeNull();
    expect(codeProblem("123456789")).not.toBeNull();
    expect(codeProblem("12a456")).not.toBeNull();
  });

  it("checks emails", () => {
    expect(emailProblem("sana@example.pk")).toBeNull();
    expect(emailProblem("sana@")).not.toBeNull();
    expect(emailProblem("")).not.toBeNull();
  });

  it("needs a new password of 8 to 72 characters, typed the same twice", () => {
    expect(passwordProblem("1234567")).not.toBeNull();
    expect(passwordProblem("a".repeat(73))).not.toBeNull();
    expect(newPasswordProblem("chai-paratha-9", "chai-paratha-9")).toBeNull();
    expect(newPasswordProblem("chai-paratha-9", "chai-paratha-8")?.en).toMatch(/do not match/);
    expect(newPasswordProblem("short", "short")?.en).toMatch(/at least 8/);
  });

  it("every message has English and Roman Urdu", () => {
    for (const m of [codeProblem("x"), emailProblem("x"), passwordProblem("x"), newPasswordProblem("abcdefgh", "abcdefgi"), RESET_SENT]) {
      expect(m?.en.trim()).toBeTruthy();
      expect(m?.ur.trim()).toBeTruthy();
    }
  });

  it("the 'code sent' message does not reveal whether an account exists", () => {
    expect(RESET_SENT.en).toMatch(/^If an account exists/);
  });
});

describe("password reset timings", () => {
  const sent = 1_800_000_000_000;
  it("keeps the code validity (10 minutes) apart from the resend wait (60 seconds)", () => {
    expect(RESET_CODE_TTL_S).toBe(600);
    expect(RESET_RESEND_S).toBe(60);
    const after61s = sent + 61_000;
    expect(secondsLeft(sent, RESET_RESEND_S, after61s)).toBe(0); // another code can be requested
    expect(secondsLeft(sent, RESET_CODE_TTL_S, after61s)).toBe(539); // and the first one is still valid
    expect(secondsLeft(null, 600, sent)).toBe(0);
    expect(clock(539)).toBe("8:59");
  });
  it("says 'expired' only after 10 minutes, and 'incorrect' before", () => {
    expect(rejectedCodeMessage(sent, sent + 75_000).en).toMatch(/^Incorrect verification code/);
    expect(rejectedCodeMessage(sent, sent + 599_000).en).not.toMatch(/expired/);
    expect(rejectedCodeMessage(sent, sent + 600_000).en).toMatch(/has expired/);
    expect(rejectedCodeMessage(null, sent).en).toMatch(/^Incorrect/);
  });
  it("reads Supabase's own wait", () => {
    expect(retryAfterS("For security purposes, you can only request this after 22 seconds.")).toBe(22);
    expect(retryAfterS("email rate limit exceeded")).toBeNull();
  });
});
