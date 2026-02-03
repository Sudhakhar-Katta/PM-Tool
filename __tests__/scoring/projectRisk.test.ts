import { describe, it, expect } from "vitest";
import {
  calculateProjectRisk,
  getRiskLevel,
  getRiskColor,
  type ProjectRiskInput,
} from "@/lib/scoring/projectRisk";

describe("Project Risk Scoring Engine", () => {
  describe("calculateProjectRisk", () => {
    describe("Deadline Risk Calculations", () => {
      it("should return 1.0 for overdue projects (negative days)", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: -5,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.deadlineRisk).toBe(1.0);
      });

      it("should return 0.9 for 0-6 days until deadline", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 5,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.deadlineRisk).toBe(0.9);
      });

      it("should return 0.6 for 7-13 days until deadline", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 10,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.deadlineRisk).toBe(0.6);
      });

      it("should return 0.3 for 14-30 days until deadline", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 20,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.deadlineRisk).toBe(0.3);
      });

      it("should return 0.1 for >30 days until deadline", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 45,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.deadlineRisk).toBe(0.1);
      });

      it("should return 0.5 for null deadline", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: null,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.deadlineRisk).toBe(0.5);
      });
    });

    describe("Staleness Risk Calculations", () => {
      it("should return 0.1 for 0-3 days since last update", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 2,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.stalenessRisk).toBe(0.1);
      });

      it("should return 0.3 for 4-7 days since last update", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 5,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.stalenessRisk).toBe(0.3);
      });

      it("should return 0.6 for 8-14 days since last update", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 10,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.stalenessRisk).toBe(0.6);
      });

      it("should return 0.9 for 15+ days since last update", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 20,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.stalenessRisk).toBe(0.9);
      });

      it("should return 0.6 for null update date", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: null,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.signals.stalenessRisk).toBe(0.6);
      });
    });

    describe("Status Risk Calculations", () => {
      it("should return correct risk for each status", () => {
        const statuses: Array<{ status: ProjectRiskInput["status"]; expected: number }> = [
          { status: "ON_TRACK", expected: 0.2 },
          { status: "IN_PROGRESS", expected: 0.4 },
          { status: "AT_RISK", expected: 0.7 },
          { status: "BLOCKED", expected: 0.95 },
        ];

        for (const { status, expected } of statuses) {
          const result = calculateProjectRisk({
            daysUntilDeadline: 30,
            daysSinceLastUpdate: 0,
            status,
            teamUtilizationPercent: 80,
            priority: "MEDIUM",
          });
          expect(result.signals.statusRisk).toBe(expected);
        }
      });
    });

    describe("Capacity Risk Calculations", () => {
      it("should return 0.2 for ≤80% utilization", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 75,
          priority: "MEDIUM",
        });
        expect(result.signals.capacityRisk).toBe(0.2);
      });

      it("should return 0.5 for 81-100% utilization", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 95,
          priority: "MEDIUM",
        });
        expect(result.signals.capacityRisk).toBe(0.5);
      });

      it("should return 0.8 for 101-120% utilization", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 110,
          priority: "MEDIUM",
        });
        expect(result.signals.capacityRisk).toBe(0.8);
      });

      it("should return 1.0 for >120% utilization", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 150,
          priority: "MEDIUM",
        });
        expect(result.signals.capacityRisk).toBe(1.0);
      });

      it("should return 0.5 for null utilization", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 0,
          status: "IN_PROGRESS",
          teamUtilizationPercent: null,
          priority: "MEDIUM",
        });
        expect(result.signals.capacityRisk).toBe(0.5);
      });
    });

    describe("Priority Risk Calculations", () => {
      it("should return correct risk for each priority", () => {
        const priorities: Array<{ priority: ProjectRiskInput["priority"]; expected: number }> = [
          { priority: "LOW", expected: 0.2 },
          { priority: "MEDIUM", expected: 0.4 },
          { priority: "HIGH", expected: 0.6 },
          { priority: "CRITICAL", expected: 0.8 },
        ];

        for (const { priority, expected } of priorities) {
          const result = calculateProjectRisk({
            daysUntilDeadline: 30,
            daysSinceLastUpdate: 0,
            status: "IN_PROGRESS",
            teamUtilizationPercent: 80,
            priority,
          });
          expect(result.signals.priorityRisk).toBe(expected);
        }
      });
    });

    describe("Weighted Score Calculation", () => {
      it("should calculate weighted score correctly", () => {
        // Using predictable inputs
        const result = calculateProjectRisk({
          daysUntilDeadline: 45, // 0.1 deadline
          daysSinceLastUpdate: 2, // 0.1 staleness
          status: "ON_TRACK", // 0.2 status
          teamUtilizationPercent: 75, // 0.2 capacity
          priority: "LOW", // 0.2 priority
        });

        // Expected: (0.1*0.30) + (0.1*0.20) + (0.2*0.20) + (0.2*0.20) + (0.2*0.10)
        // = 0.03 + 0.02 + 0.04 + 0.04 + 0.02 = 0.15 = 15
        expect(result.score).toBe(15);
      });

      it("should calculate high risk score correctly", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: -5, // 1.0 deadline (overdue)
          daysSinceLastUpdate: 20, // 0.9 staleness
          status: "BLOCKED", // 0.95 status
          teamUtilizationPercent: 150, // 1.0 capacity
          priority: "CRITICAL", // 0.8 priority
        });

        // Expected: (1.0*0.30) + (0.9*0.20) + (0.95*0.20) + (1.0*0.20) + (0.8*0.10)
        // = 0.30 + 0.18 + 0.19 + 0.20 + 0.08 = 0.95 = 95
        expect(result.score).toBe(95);
      });

      it("should clamp score to 0-100 range", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: -100,
          daysSinceLastUpdate: 100,
          status: "BLOCKED",
          teamUtilizationPercent: 500,
          priority: "CRITICAL",
        });

        expect(result.score).toBeGreaterThanOrEqual(0);
        expect(result.score).toBeLessThanOrEqual(100);
      });
    });

    describe("Confidence Calculation", () => {
      it("should return High confidence when no null inputs", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 30,
          daysSinceLastUpdate: 5,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.confidence).toBe("High");
      });

      it("should return Medium confidence with 1 null input", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: null,
          daysSinceLastUpdate: 5,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.confidence).toBe("Medium");
      });

      it("should return Low confidence with 2+ null inputs", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: null,
          daysSinceLastUpdate: null,
          status: "IN_PROGRESS",
          teamUtilizationPercent: 80,
          priority: "MEDIUM",
        });
        expect(result.confidence).toBe("Low");
      });
    });

    describe("Reasons Generation", () => {
      it("should return exactly 3 reasons", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: 5,
          daysSinceLastUpdate: 20,
          status: "BLOCKED",
          teamUtilizationPercent: 150,
          priority: "CRITICAL",
        });
        expect(result.reasons).toHaveLength(3);
      });

      it("should return reasons sorted by risk value", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: -5, // 1.0 - highest
          daysSinceLastUpdate: 2, // 0.1 - lowest
          status: "BLOCKED", // 0.95 - second highest
          teamUtilizationPercent: 75, // 0.2 - low
          priority: "LOW", // 0.2 - low
        });

        // First reason should be about deadline (highest risk)
        expect(result.reasons[0]).toContain("Deadline");
      });

      it("should include reason for unknown data", () => {
        const result = calculateProjectRisk({
          daysUntilDeadline: null,
          daysSinceLastUpdate: null,
          status: "IN_PROGRESS",
          teamUtilizationPercent: null,
          priority: "MEDIUM",
        });

        const hasUnknownReason = result.reasons.some(
          (r) => r.includes("unavailable") || r.includes("unknown") || r.includes("uncertainty")
        );
        expect(hasUnknownReason).toBe(true);
      });
    });
  });

  describe("Helper Functions", () => {
    describe("getRiskLevel", () => {
      it("should return 'low' for score < 40", () => {
        expect(getRiskLevel(0)).toBe("low");
        expect(getRiskLevel(20)).toBe("low");
        expect(getRiskLevel(39)).toBe("low");
      });

      it("should return 'medium' for score 40-69", () => {
        expect(getRiskLevel(40)).toBe("medium");
        expect(getRiskLevel(55)).toBe("medium");
        expect(getRiskLevel(69)).toBe("medium");
      });

      it("should return 'high' for score >= 70", () => {
        expect(getRiskLevel(70)).toBe("high");
        expect(getRiskLevel(85)).toBe("high");
        expect(getRiskLevel(100)).toBe("high");
      });
    });

    describe("getRiskColor", () => {
      it("should return 'green' for score < 40", () => {
        expect(getRiskColor(30)).toBe("green");
      });

      it("should return 'yellow' for score 40-69", () => {
        expect(getRiskColor(50)).toBe("yellow");
      });

      it("should return 'red' for score >= 70", () => {
        expect(getRiskColor(80)).toBe("red");
      });
    });
  });
});
