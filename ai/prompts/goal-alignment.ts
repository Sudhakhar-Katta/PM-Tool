import { GoalAlignmentInput } from "../schemas/goal-alignment";

export function buildGoalAlignmentPrompt(input: GoalAlignmentInput): string {
  const projectList = input.relatedProjects
    .map(
      (p, idx) =>
        `${idx + 1}. ${p.name} (${p.status})${
          p.recentUpdates.length > 0
            ? `\n   Recent updates: ${p.recentUpdates.slice(0, 3).join("; ")}`
            : ""
        }`
    )
    .join("\n");

  return `Analyze the alignment between this goal and related projects.

GOAL:
- Title: ${input.goalTitle}
- Description: ${input.goalDescription || "Not provided"}
- Target Metric: ${input.metricTarget || "Not set"}
- Owner Team: ${input.teamName}

RELATED PROJECTS (${input.relatedProjects.length}):
${projectList || "No related projects found."}

Analyze:
1. Summarize the overall progress toward this goal (2-3 sentences)
2. Rate alignment (0-100) based on project status and updates
3. Determine if this goal is at risk
4. List any risk factors
5. List positive signals
6. Provide 2-3 recommendations

Respond in JSON format:
{
  "progressSummary": "...",
  "alignmentScore": number,
  "isAtRisk": boolean,
  "riskFactors": ["..."],
  "positiveSignals": ["..."],
  "recommendations": ["..."]
}`;
}
