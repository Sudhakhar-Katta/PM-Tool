/**
 * AI Explanation Layer for Risk Scores
 * 
 * This module takes ALREADY COMPUTED scores from the deterministic scoring
 * engines and uses AI to provide:
 * - Natural language explanations
 * - Suggested actions
 * - Questions for stakeholders to ask
 * 
 * IMPORTANT: The AI NEVER changes the score. It only explains it.
 */

import { z } from "zod";
import { callAi } from "@/ai/client";
import { ProjectRiskResult } from "@/lib/scoring/projectRisk";
import { EmployeeLoadResult } from "@/lib/scoring/employeeLoad";

// ============================================================================
// Types
// ============================================================================

export type RiskExplanation = {
  summary: string; // 2-3 sentence explanation
  suggestedActions: string[]; // 3 recommended actions
  questionsToAsk: string[]; // 2 questions for PM/manager
};

export type ExplainRiskInput = {
  scoreType: "project_risk" | "employee_load";
  score: number;
  confidence: "Low" | "Medium" | "High";
  reasons: string[];
  signals: Record<string, number>;
  context?: {
    entityName?: string; // Project or employee name
    additionalInfo?: string; // Any extra context
  };
};

// ============================================================================
// Schema for AI Response Validation
// ============================================================================

const riskExplanationSchema = z.object({
  summary: z.string(),
  suggestedActions: z.array(z.string()).min(1).max(5),
  questionsToAsk: z.array(z.string()).min(1).max(3),
});

// ============================================================================
// Prompt Builder
// ============================================================================

function buildExplanationPrompt(input: ExplainRiskInput): string {
  const scoreTypeLabel = input.scoreType === "project_risk" 
    ? "Project Risk Score" 
    : "Employee Load Score";
  
  const entityContext = input.context?.entityName 
    ? `for "${input.context.entityName}"` 
    : "";
  
  const signalsFormatted = Object.entries(input.signals)
    .map(([key, value]) => `  - ${formatSignalName(key)}: ${Math.round(value * 100)}%`)
    .join("\n");

  return `You are an operations analyst assistant. Explain the following ${scoreTypeLabel} ${entityContext}.

SCORE: ${input.score}/100
CONFIDENCE: ${input.confidence}
TOP RISK FACTORS:
${input.reasons.map(r => `  - ${r}`).join("\n")}

SIGNAL BREAKDOWN:
${signalsFormatted}

${input.context?.additionalInfo ? `ADDITIONAL CONTEXT: ${input.context.additionalInfo}` : ""}

Provide your response as JSON with:
1. "summary": A 2-3 sentence plain-English explanation of what this score means and why it's at this level. Be specific and actionable.
2. "suggestedActions": Exactly 3 concrete actions to reduce risk or address issues. Be specific, not generic.
3. "questionsToAsk": Exactly 2 probing questions a PM or manager should ask to understand the situation better.

IMPORTANT RULES:
- Do NOT suggest changing the score
- Focus on practical, immediate actions
- Use plain language, avoid jargon
- Be concise but specific

Respond with valid JSON only.`;
}

/**
 * Format signal keys into readable names
 */
function formatSignalName(key: string): string {
  const mapping: Record<string, string> = {
    deadlineRisk: "Deadline Risk",
    stalenessRisk: "Update Staleness",
    statusRisk: "Status Risk",
    capacityRisk: "Capacity Risk",
    priorityRisk: "Priority Impact",
    utilizationRisk: "Utilization",
    projectCountRisk: "Project Count",
    contextSwitchRisk: "Context Switching",
  };
  return mapping[key] || key;
}

// ============================================================================
// Main Function
// ============================================================================

/**
 * Get AI-powered explanation for a computed risk score
 * 
 * @param organizationId - Organization for rate limiting
 * @param input - The scoring result to explain
 * @returns AI-generated explanation, or fallback if AI fails
 */
export async function explainRiskScore(
  organizationId: string,
  input: ExplainRiskInput
): Promise<RiskExplanation> {
  const prompt = buildExplanationPrompt(input);

  try {
    const response = await callAi<RiskExplanation>({
      organizationId,
      feature: `explain_${input.scoreType}`,
      prompt,
      input: {
        score: input.score,
        confidence: input.confidence,
        reasons: input.reasons,
      },
      maxTokens: 500,
    });

    if (response.success && response.data) {
      const validated = riskExplanationSchema.safeParse(response.data);
      if (validated.success) {
        return {
          summary: validated.data.summary,
          suggestedActions: validated.data.suggestedActions.slice(0, 3),
          questionsToAsk: validated.data.questionsToAsk.slice(0, 2),
        };
      }
    }
  } catch (error) {
    console.error("AI explanation failed:", error);
  }

  // Fallback if AI fails
  return generateFallbackExplanation(input);
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generate a deterministic fallback explanation if AI is unavailable
 */
function generateFallbackExplanation(input: ExplainRiskInput): RiskExplanation {
  const scoreLevel = input.score >= 70 ? "high" : input.score >= 40 ? "moderate" : "low";
  const entityType = input.scoreType === "project_risk" ? "project" : "employee";

  const summaryByLevel: Record<string, string> = {
    high: `This ${entityType} shows a ${scoreLevel}-risk score of ${input.score}/100. Immediate attention is recommended. Key concerns: ${input.reasons.slice(0, 2).join("; ")}.`,
    moderate: `This ${entityType} has a ${scoreLevel}-risk score of ${input.score}/100, indicating some areas need attention. Main factors: ${input.reasons.slice(0, 2).join("; ")}.`,
    low: `This ${entityType} shows a healthy score of ${input.score}/100. Current indicators suggest things are on track. Continue monitoring: ${input.reasons[0] || "standard metrics"}.`,
  };

  const actions = input.scoreType === "project_risk"
    ? [
        "Review and update project status with the team",
        "Check deadline feasibility and adjust if needed",
        "Ensure resource allocation matches project needs",
      ]
    : [
        "Discuss workload distribution with the employee",
        "Review project assignments for prioritization opportunities",
        "Consider redistributing tasks if overloaded",
      ];

  const questions = input.scoreType === "project_risk"
    ? [
        "What blockers are preventing progress on this project?",
        "Is the current timeline still realistic given the team's capacity?",
      ]
    : [
        "How are you feeling about your current workload?",
        "Are there any tasks that could be delegated or deprioritized?",
      ];

  return {
    summary: summaryByLevel[scoreLevel],
    suggestedActions: actions,
    questionsToAsk: questions,
  };
}

// ============================================================================
// Convenience Functions for Common Use Cases
// ============================================================================

/**
 * Explain a project risk result
 */
export async function explainProjectRisk(
  organizationId: string,
  result: ProjectRiskResult,
  projectName?: string
): Promise<RiskExplanation> {
  return explainRiskScore(organizationId, {
    scoreType: "project_risk",
    score: result.score,
    confidence: result.confidence,
    reasons: result.reasons,
    signals: result.signals,
    context: {
      entityName: projectName,
    },
  });
}

/**
 * Explain an employee load result
 */
export async function explainEmployeeLoad(
  organizationId: string,
  result: EmployeeLoadResult,
  employeeName?: string
): Promise<RiskExplanation> {
  return explainRiskScore(organizationId, {
    scoreType: "employee_load",
    score: result.score,
    confidence: result.confidence,
    reasons: result.reasons,
    signals: result.signals,
    context: {
      entityName: employeeName,
    },
  });
}
