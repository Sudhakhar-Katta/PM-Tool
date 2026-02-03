import { describe, it, expect } from "vitest";
import { calculateRiskScore, daysUntilDeadline, hashString } from "@/lib/utils";

describe("calculateRiskScore", () => {
  it("returns 0 for healthy project", () => {
    const futureDeadline = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000); // 60 days
    const score = calculateRiskScore(futureDeadline, "IN_PROGRESS", 1, 50);
    expect(score).toBeLessThan(20);
  });

  it("increases score for approaching deadline", () => {
    const nearDeadline = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000); // 5 days
    const score = calculateRiskScore(nearDeadline, "IN_PROGRESS", 1, 50);
    expect(score).toBeGreaterThanOrEqual(30);
  });

  it("increases score for overdue deadline", () => {
    const pastDeadline = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000); // -5 days
    const score = calculateRiskScore(pastDeadline, "IN_PROGRESS", 1, 50);
    expect(score).toBeGreaterThanOrEqual(40);
  });

  it("increases score for ON_HOLD status", () => {
    const futureDeadline = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const scoreActive = calculateRiskScore(futureDeadline, "IN_PROGRESS", 1, 50);
    const scoreOnHold = calculateRiskScore(futureDeadline, "ON_HOLD", 1, 50);
    expect(scoreOnHold).toBeGreaterThan(scoreActive);
  });

  it("increases score for stale updates", () => {
    const futureDeadline = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const scoreRecent = calculateRiskScore(futureDeadline, "IN_PROGRESS", 1, 50);
    const scoreStale = calculateRiskScore(futureDeadline, "IN_PROGRESS", 20, 50);
    expect(scoreStale).toBeGreaterThan(scoreRecent);
  });

  it("increases score for under-resourced projects", () => {
    const futureDeadline = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const scoreNormal = calculateRiskScore(futureDeadline, "IN_PROGRESS", 1, 50);
    const scoreUnderResourced = calculateRiskScore(futureDeadline, "IN_PROGRESS", 1, 10);
    expect(scoreUnderResourced).toBeGreaterThan(scoreNormal);
  });

  it("caps score at 100", () => {
    const pastDeadline = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const score = calculateRiskScore(pastDeadline, "ON_HOLD", 30, 5);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("handles null deadline", () => {
    const score = calculateRiskScore(null, "IN_PROGRESS", 1, 50);
    expect(score).toBeDefined();
    expect(typeof score).toBe("number");
  });
});

describe("daysUntilDeadline", () => {
  it("returns positive for future date", () => {
    const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const days = daysUntilDeadline(future);
    expect(days).toBeGreaterThan(0);
  });

  it("returns negative for past date", () => {
    const past = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const days = daysUntilDeadline(past);
    expect(days).toBeLessThan(0);
  });

  it("returns null for null input", () => {
    const days = daysUntilDeadline(null);
    expect(days).toBeNull();
  });
});

describe("hashString", () => {
  it("returns consistent hash for same input", () => {
    const hash1 = hashString("test input");
    const hash2 = hashString("test input");
    expect(hash1).toBe(hash2);
  });

  it("returns different hash for different input", () => {
    const hash1 = hashString("input 1");
    const hash2 = hashString("input 2");
    expect(hash1).not.toBe(hash2);
  });

  it("returns a string", () => {
    const hash = hashString("test");
    expect(typeof hash).toBe("string");
  });
});
