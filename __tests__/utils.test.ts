import { describe, it, expect } from "vitest";
import {
  calculateRiskScore,
  calculateMTTR,
  formatDate,
  formatDateTime,
  daysUntilDeadline,
  generateSlug,
  hashString,
  truncate,
  getInitials,
} from "@/lib/utils";

describe("calculateRiskScore", () => {
  const today = new Date();
  
  describe("deadline proximity scoring", () => {
    it("should return 40 points for overdue projects", () => {
      const pastDeadline = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const score = calculateRiskScore(pastDeadline, "IN_PROGRESS", 0, 50);
      expect(score).toBeGreaterThanOrEqual(40);
    });

    it("should return 30 points for projects due within 7 days", () => {
      const deadline = new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000);
      const score = calculateRiskScore(deadline, "IN_PROGRESS", 0, 50);
      expect(score).toBeGreaterThanOrEqual(30);
    });

    it("should return 20 points for projects due within 14 days", () => {
      const deadline = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000);
      const score = calculateRiskScore(deadline, "IN_PROGRESS", 0, 50);
      expect(score).toBeGreaterThanOrEqual(20);
    });

    it("should return 10 points for projects due within 30 days", () => {
      const deadline = new Date(today.getTime() + 20 * 24 * 60 * 60 * 1000);
      const score = calculateRiskScore(deadline, "IN_PROGRESS", 0, 50);
      expect(score).toBeGreaterThanOrEqual(10);
    });

    it("should return 0 deadline points for projects due after 30 days", () => {
      const deadline = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
      const score = calculateRiskScore(deadline, "IN_PROGRESS", 0, 50);
      expect(score).toBeLessThan(10);
    });

    it("should handle null deadline gracefully", () => {
      const score = calculateRiskScore(null, "IN_PROGRESS", 0, 50);
      expect(score).toBeDefined();
      expect(score).toBeGreaterThanOrEqual(0);
    });
  });

  describe("status scoring", () => {
    it("should add 20 points for ON_HOLD status", () => {
      const farDeadline = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
      const onHoldScore = calculateRiskScore(farDeadline, "ON_HOLD", 0, 50);
      const inProgressScore = calculateRiskScore(farDeadline, "IN_PROGRESS", 0, 50);
      expect(onHoldScore).toBe(inProgressScore + 20);
    });

    it("should add 15 points for PLANNING with near deadline", () => {
      const nearDeadline = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000);
      const planningScore = calculateRiskScore(nearDeadline, "PLANNING", 0, 50);
      const inProgressScore = calculateRiskScore(nearDeadline, "IN_PROGRESS", 0, 50);
      expect(planningScore).toBe(inProgressScore + 15);
    });
  });

  describe("update frequency scoring", () => {
    it("should add 25 points for projects not updated in 14+ days", () => {
      const farDeadline = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
      const staleScore = calculateRiskScore(farDeadline, "IN_PROGRESS", 15, 50);
      const freshScore = calculateRiskScore(farDeadline, "IN_PROGRESS", 0, 50);
      expect(staleScore).toBe(freshScore + 25);
    });

    it("should add 15 points for projects not updated in 7-14 days", () => {
      const farDeadline = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
      const staleScore = calculateRiskScore(farDeadline, "IN_PROGRESS", 10, 50);
      const freshScore = calculateRiskScore(farDeadline, "IN_PROGRESS", 0, 50);
      expect(staleScore).toBe(freshScore + 15);
    });

    it("should add 5 points for projects not updated in 3-7 days", () => {
      const farDeadline = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
      const staleScore = calculateRiskScore(farDeadline, "IN_PROGRESS", 5, 50);
      const freshScore = calculateRiskScore(farDeadline, "IN_PROGRESS", 0, 50);
      expect(staleScore).toBe(freshScore + 5);
    });
  });

  describe("timesheet load scoring", () => {
    it("should add 15 points for under-resourced projects (<20%)", () => {
      const farDeadline = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
      const underResourced = calculateRiskScore(farDeadline, "IN_PROGRESS", 0, 10);
      const normalLoad = calculateRiskScore(farDeadline, "IN_PROGRESS", 0, 50);
      expect(underResourced).toBe(normalLoad + 15);
    });

    it("should add 10 points for over-allocated projects (>120%)", () => {
      const farDeadline = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
      const overAllocated = calculateRiskScore(farDeadline, "IN_PROGRESS", 0, 130);
      const normalLoad = calculateRiskScore(farDeadline, "IN_PROGRESS", 0, 50);
      expect(overAllocated).toBe(normalLoad + 10);
    });
  });

  describe("max score", () => {
    it("should cap score at 100", () => {
      const pastDeadline = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const score = calculateRiskScore(pastDeadline, "ON_HOLD", 30, 10);
      expect(score).toBeLessThanOrEqual(100);
    });
  });
});

describe("calculateMTTR", () => {
  it("should return 0 for empty incident array", () => {
    const mttr = calculateMTTR([]);
    expect(mttr).toBe(0);
  });

  it("should return 0 if no incidents are resolved", () => {
    const incidents = [
      { startedAt: new Date(), endedAt: null },
      { startedAt: new Date(), endedAt: null },
    ];
    const mttr = calculateMTTR(incidents);
    expect(mttr).toBe(0);
  });

  it("should calculate correct MTTR for resolved incidents", () => {
    const now = new Date();
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const fourHoursAgo = new Date(now.getTime() - 4 * 60 * 60 * 1000);
    
    const incidents = [
      { startedAt: fourHoursAgo, endedAt: twoHoursAgo }, // 2 hours
      { startedAt: twoHoursAgo, endedAt: now }, // 2 hours
    ];
    
    const mttr = calculateMTTR(incidents);
    expect(mttr).toBe(2); // Average of 2 hours
  });

  it("should ignore unresolved incidents in calculation", () => {
    const now = new Date();
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    
    const incidents = [
      { startedAt: twoHoursAgo, endedAt: now }, // 2 hours resolved
      { startedAt: new Date(), endedAt: null }, // Unresolved
    ];
    
    const mttr = calculateMTTR(incidents);
    expect(mttr).toBe(2);
  });
});

describe("daysUntilDeadline", () => {
  it("should return null for null deadline", () => {
    expect(daysUntilDeadline(null)).toBeNull();
  });

  it("should return positive number for future deadline", () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    const days = daysUntilDeadline(futureDate);
    expect(days).toBeGreaterThan(0);
  });

  it("should return negative number for past deadline", () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 10);
    const days = daysUntilDeadline(pastDate);
    expect(days).toBeLessThan(0);
  });

  it("should accept string dates", () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 5);
    const days = daysUntilDeadline(futureDate.toISOString());
    expect(days).toBeGreaterThan(0);
  });
});

describe("formatDate", () => {
  it("should format date correctly", () => {
    const date = new Date(2024, 0, 15); // Jan 15, 2024
    expect(formatDate(date)).toBe("Jan 15, 2024");
  });

  it("should accept string dates", () => {
    const dateStr = "2024-06-20T12:00:00Z";
    expect(formatDate(dateStr)).toBe("Jun 20, 2024");
  });
});

describe("formatDateTime", () => {
  it("should format datetime correctly", () => {
    const date = new Date(2024, 0, 15, 14, 30); // Jan 15, 2024 2:30 PM
    const formatted = formatDateTime(date);
    expect(formatted).toContain("Jan 15, 2024");
    expect(formatted).toContain("2:30 PM");
  });
});

describe("generateSlug", () => {
  it("should convert to lowercase", () => {
    expect(generateSlug("Hello World")).toBe("hello-world");
  });

  it("should replace spaces with hyphens", () => {
    expect(generateSlug("my project name")).toBe("my-project-name");
  });

  it("should remove special characters", () => {
    expect(generateSlug("Project #1 (Beta)")).toBe("project-1-beta");
  });

  it("should remove leading and trailing hyphens", () => {
    expect(generateSlug("  test  ")).toBe("test");
  });
});

describe("hashString", () => {
  it("should return consistent hash for same string", () => {
    const hash1 = hashString("test");
    const hash2 = hashString("test");
    expect(hash1).toBe(hash2);
  });

  it("should return different hashes for different strings", () => {
    const hash1 = hashString("test1");
    const hash2 = hashString("test2");
    expect(hash1).not.toBe(hash2);
  });

  it("should return a hexadecimal string", () => {
    const hash = hashString("test");
    expect(hash).toMatch(/^[0-9a-f]+$/);
  });
});

describe("truncate", () => {
  it("should not truncate strings shorter than limit", () => {
    expect(truncate("hello", 10)).toBe("hello");
  });

  it("should truncate strings longer than limit", () => {
    expect(truncate("hello world", 5)).toBe("hello...");
  });

  it("should handle exact length", () => {
    expect(truncate("hello", 5)).toBe("hello");
  });
});

describe("getInitials", () => {
  it("should return first letters of two words", () => {
    expect(getInitials("John Doe")).toBe("JD");
  });

  it("should handle single word", () => {
    expect(getInitials("Admin")).toBe("A");
  });

  it("should limit to two characters", () => {
    expect(getInitials("John Michael Doe")).toBe("JM");
  });

  it("should uppercase initials", () => {
    expect(getInitials("john doe")).toBe("JD");
  });
});
