import { describe, it, expect } from "vitest";
import {
  calculateEmployeeLoad,
  getLoadLevel,
  getLoadColor,
  type EmployeeLoadInput,
} from "@/lib/scoring/employeeLoad";

describe("Employee Load Scoring Engine", () => {
  describe("calculateEmployeeLoad", () => {
    describe("Utilization Risk Calculations", () => {
      it("should return 0.2 for ≤80% utilization", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 32,
          weeklyCapacityHours: 40,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.utilizationRisk).toBe(0.2);
      });

      it("should return 0.5 for 81-100% utilization", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 38,
          weeklyCapacityHours: 40,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.utilizationRisk).toBe(0.5);
      });

      it("should return 0.8 for 101-120% utilization", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 44,
          weeklyCapacityHours: 40,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.utilizationRisk).toBe(0.8);
      });

      it("should return 1.0 for >120% utilization", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 52,
          weeklyCapacityHours: 40,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.utilizationRisk).toBe(1.0);
      });

      it("should return 0.5 for null hours logged", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: null,
          weeklyCapacityHours: 40,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.utilizationRisk).toBe(0.5);
      });

      it("should return 0.5 for null capacity", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: null,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.utilizationRisk).toBe(0.5);
      });

      it("should return 0.5 for zero capacity", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 0,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.utilizationRisk).toBe(0.5);
      });
    });

    describe("Project Count Risk Calculations", () => {
      it("should return 0.2 for ≤2 projects", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.projectCountRisk).toBe(0.2);
      });

      it("should return 0.5 for 3-4 projects", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 4,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.projectCountRisk).toBe(0.5);
      });

      it("should return 0.8 for 5-6 projects", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 6,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.projectCountRisk).toBe(0.8);
      });

      it("should return 1.0 for 7+ projects", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 8,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.projectCountRisk).toBe(1.0);
      });

      it("should return 0.5 for null project count", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: null,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.projectCountRisk).toBe(0.5);
      });
    });

    describe("Context Switch Risk Calculations", () => {
      it("should return 0.2 for 0-1 high priority projects", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 2,
          highPriorityProjectCount: 1,
        });
        expect(result.signals.contextSwitchRisk).toBe(0.2);
      });

      it("should return 0.6 for 2-3 high priority projects", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 3,
          highPriorityProjectCount: 3,
        });
        expect(result.signals.contextSwitchRisk).toBe(0.6);
      });

      it("should return 0.9 for 4+ high priority projects", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 5,
          highPriorityProjectCount: 5,
        });
        expect(result.signals.contextSwitchRisk).toBe(0.9);
      });

      it("should return 0.5 for null high priority count", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 2,
          highPriorityProjectCount: null,
        });
        expect(result.signals.contextSwitchRisk).toBe(0.5);
      });
    });

    describe("Weighted Score Calculation", () => {
      it("should calculate low load score correctly", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 30, // 75% = 0.2 utilization
          weeklyCapacityHours: 40,
          activeProjectCount: 2, // 0.2 project count
          highPriorityProjectCount: 1, // 0.2 context switch
        });

        // Expected: (0.2*0.5) + (0.2*0.3) + (0.2*0.2)
        // = 0.10 + 0.06 + 0.04 = 0.20 = 20
        expect(result.score).toBe(20);
      });

      it("should calculate high load score correctly", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 52, // 130% = 1.0 utilization
          weeklyCapacityHours: 40,
          activeProjectCount: 8, // 1.0 project count
          highPriorityProjectCount: 5, // 0.9 context switch
        });

        // Expected: (1.0*0.5) + (1.0*0.3) + (0.9*0.2)
        // = 0.50 + 0.30 + 0.18 = 0.98 = 98
        expect(result.score).toBe(98);
      });

      it("should clamp score to 0-100 range", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 200,
          weeklyCapacityHours: 40,
          activeProjectCount: 20,
          highPriorityProjectCount: 20,
        });

        expect(result.score).toBeGreaterThanOrEqual(0);
        expect(result.score).toBeLessThanOrEqual(100);
      });
    });

    describe("Confidence Calculation", () => {
      it("should return High confidence when no null inputs", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 40,
          weeklyCapacityHours: 40,
          activeProjectCount: 3,
          highPriorityProjectCount: 1,
        });
        expect(result.confidence).toBe("High");
      });

      it("should return Medium confidence with 1 null input group", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: null,
          weeklyCapacityHours: 40,
          activeProjectCount: 3,
          highPriorityProjectCount: 1,
        });
        expect(result.confidence).toBe("Medium");
      });

      it("should return Low confidence with 2+ null input groups", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: null,
          weeklyCapacityHours: null,
          activeProjectCount: null,
          highPriorityProjectCount: 1,
        });
        expect(result.confidence).toBe("Low");
      });
    });

    describe("Reasons Generation", () => {
      it("should return 3 reasons", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 50,
          weeklyCapacityHours: 40,
          activeProjectCount: 6,
          highPriorityProjectCount: 4,
        });
        expect(result.reasons).toHaveLength(3);
      });

      it("should return reasons sorted by risk value", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: 52, // 1.0 - highest
          weeklyCapacityHours: 40,
          activeProjectCount: 2, // 0.2 - lowest
          highPriorityProjectCount: 1, // 0.2 - lowest
        });

        // First reason should be about utilization (highest risk)
        expect(result.reasons[0]).toMatch(/capacity|workload|over/i);
      });

      it("should include reason for unknown data", () => {
        const result = calculateEmployeeLoad({
          hoursLoggedThisWeek: null,
          weeklyCapacityHours: null,
          activeProjectCount: null,
          highPriorityProjectCount: null,
        });

        const hasUnknownReason = result.reasons.some(
          (r) => r.includes("unavailable") || r.includes("unknown")
        );
        expect(hasUnknownReason).toBe(true);
      });
    });
  });

  describe("Helper Functions", () => {
    describe("getLoadLevel", () => {
      it("should return 'low' for score < 30", () => {
        expect(getLoadLevel(0)).toBe("low");
        expect(getLoadLevel(15)).toBe("low");
        expect(getLoadLevel(29)).toBe("low");
      });

      it("should return 'moderate' for score 30-49", () => {
        expect(getLoadLevel(30)).toBe("moderate");
        expect(getLoadLevel(40)).toBe("moderate");
        expect(getLoadLevel(49)).toBe("moderate");
      });

      it("should return 'high' for score 50-69", () => {
        expect(getLoadLevel(50)).toBe("high");
        expect(getLoadLevel(60)).toBe("high");
        expect(getLoadLevel(69)).toBe("high");
      });

      it("should return 'critical' for score >= 70", () => {
        expect(getLoadLevel(70)).toBe("critical");
        expect(getLoadLevel(85)).toBe("critical");
        expect(getLoadLevel(100)).toBe("critical");
      });
    });

    describe("getLoadColor", () => {
      it("should return 'green' for score < 30", () => {
        expect(getLoadColor(20)).toBe("green");
      });

      it("should return 'yellow' for score 30-49", () => {
        expect(getLoadColor(40)).toBe("yellow");
      });

      it("should return 'orange' for score 50-69", () => {
        expect(getLoadColor(60)).toBe("orange");
      });

      it("should return 'red' for score >= 70", () => {
        expect(getLoadColor(80)).toBe("red");
      });
    });
  });

  describe("Edge Cases", () => {
    it("should handle all zero inputs", () => {
      const result = calculateEmployeeLoad({
        hoursLoggedThisWeek: 0,
        weeklyCapacityHours: 40,
        activeProjectCount: 0,
        highPriorityProjectCount: 0,
      });

      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBe("High");
    });

    it("should handle extreme overload", () => {
      const result = calculateEmployeeLoad({
        hoursLoggedThisWeek: 100,
        weeklyCapacityHours: 40,
        activeProjectCount: 15,
        highPriorityProjectCount: 10,
      });

      expect(result.score).toBeGreaterThanOrEqual(90);
      expect(result.signals.utilizationRisk).toBe(1.0);
      expect(result.signals.projectCountRisk).toBe(1.0);
      expect(result.signals.contextSwitchRisk).toBe(0.9);
    });
  });
});
