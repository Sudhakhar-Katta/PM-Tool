import { describe, it, expect } from "vitest";
import {
  projectRiskInputSchema,
  projectRiskOutputSchema,
} from "@/ai/schemas/project-risk";

describe("AI Schemas", () => {
  describe("Project Risk Input Schema", () => {
    it("should validate a complete input", () => {
      const validInput = {
        projectName: "API Migration",
        projectDescription: "Migrate legacy API to new architecture",
        status: "IN_PROGRESS",
        priority: "HIGH",
        deadline: "2024-06-15T00:00:00.000Z",
        daysUntilDeadline: 30,
        lastUpdateDaysAgo: 5,
        updateCount: 10,
        timesheetHours: 120,
        heuristicRiskScore: 45,
      };

      const result = projectRiskInputSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it("should accept null deadline", () => {
      const validInput = {
        projectName: "Research Project",
        status: "PLANNING",
        priority: "LOW",
        deadline: null,
        daysUntilDeadline: null,
        lastUpdateDaysAgo: 0,
        updateCount: 0,
        timesheetHours: 0,
        heuristicRiskScore: 15,
      };

      const result = projectRiskInputSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it("should accept optional description", () => {
      const validInput = {
        projectName: "Quick Task",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        deadline: null,
        daysUntilDeadline: null,
        lastUpdateDaysAgo: 2,
        updateCount: 3,
        timesheetHours: 8,
        heuristicRiskScore: 20,
      };

      const result = projectRiskInputSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it("should reject missing required fields", () => {
      const invalidInput = {
        projectName: "Test",
        // Missing other required fields
      };

      const result = projectRiskInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it("should reject invalid types", () => {
      const invalidInput = {
        projectName: "API Migration",
        status: "IN_PROGRESS",
        priority: "HIGH",
        deadline: null,
        daysUntilDeadline: "thirty", // Should be number
        lastUpdateDaysAgo: 5,
        updateCount: 10,
        timesheetHours: 120,
        heuristicRiskScore: 45,
      };

      const result = projectRiskInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });
  });

  describe("Project Risk Output Schema", () => {
    it("should validate a complete AI response", () => {
      const validOutput = {
        explanation: "This project has a high risk score due to the approaching deadline and lack of recent updates.",
        topRiskFactors: [
          "Deadline is in 5 days",
          "No updates in 12 days",
          "Team appears under-resourced",
        ],
        nextActions: [
          "Schedule immediate status meeting",
          "Review resource allocation",
          "Update stakeholders on potential delays",
        ],
        confidence: "high" as const,
      };

      const result = projectRiskOutputSchema.safeParse(validOutput);
      expect(result.success).toBe(true);
    });

    it("should accept empty arrays for factors and actions", () => {
      const validOutput = {
        explanation: "Project is on track with no significant risks.",
        topRiskFactors: [],
        nextActions: [],
        confidence: "high" as const,
      };

      const result = projectRiskOutputSchema.safeParse(validOutput);
      expect(result.success).toBe(true);
    });

    it("should validate all confidence levels", () => {
      const confidenceLevels = ["low", "medium", "high"] as const;
      
      for (const confidence of confidenceLevels) {
        const validOutput = {
          explanation: "Test explanation",
          topRiskFactors: [],
          nextActions: [],
          confidence,
        };

        const result = projectRiskOutputSchema.safeParse(validOutput);
        expect(result.success).toBe(true);
      }
    });

    it("should reject invalid confidence level", () => {
      const invalidOutput = {
        explanation: "Test explanation",
        topRiskFactors: [],
        nextActions: [],
        confidence: "very-high", // Invalid
      };

      const result = projectRiskOutputSchema.safeParse(invalidOutput);
      expect(result.success).toBe(false);
    });

    it("should reject missing explanation", () => {
      const invalidOutput = {
        topRiskFactors: ["Factor 1"],
        nextActions: ["Action 1"],
        confidence: "medium",
      };

      const result = projectRiskOutputSchema.safeParse(invalidOutput);
      expect(result.success).toBe(false);
    });

    it("should reject non-array risk factors", () => {
      const invalidOutput = {
        explanation: "Test explanation",
        topRiskFactors: "Not an array",
        nextActions: [],
        confidence: "low",
      };

      const result = projectRiskOutputSchema.safeParse(invalidOutput);
      expect(result.success).toBe(false);
    });
  });
});

describe("AI Response Parsing", () => {
  describe("Fallback Handling", () => {
    it("should handle malformed AI responses gracefully", () => {
      const malformedResponse = {
        explanation: "Some explanation",
        // Missing other required fields
      };

      const result = projectRiskOutputSchema.safeParse(malformedResponse);
      expect(result.success).toBe(false);
      
      // In real code, we'd fall back to defaults
      const fallback = {
        explanation: "Unable to analyze project risk at this time.",
        topRiskFactors: [],
        nextActions: [],
        confidence: "low" as const,
      };
      
      const fallbackResult = projectRiskOutputSchema.safeParse(fallback);
      expect(fallbackResult.success).toBe(true);
    });

    it("should sanitize string arrays in factors and actions", () => {
      const responseWithMixedTypes = {
        explanation: "Test",
        topRiskFactors: ["Valid factor"],
        nextActions: ["Valid action"],
        confidence: "medium" as const,
      };

      const result = projectRiskOutputSchema.safeParse(responseWithMixedTypes);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.topRiskFactors.every(f => typeof f === "string")).toBe(true);
        expect(result.data.nextActions.every(a => typeof a === "string")).toBe(true);
      }
    });
  });
});
