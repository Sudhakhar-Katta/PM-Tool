import { ProjectRiskInput } from "../schemas/project-risk";

export function buildProjectRiskPrompt(input: ProjectRiskInput): string {
  return `Analyze the following project and explain its risk level. The heuristic risk score is ${input.heuristicRiskScore}/100.

PROJECT DETAILS:
- Name: ${input.projectName}
- Description: ${input.projectDescription || "Not provided"}
- Status: ${input.status}
- Priority: ${input.priority}
- Deadline: ${input.deadline || "Not set"}
- Days until deadline: ${input.daysUntilDeadline ?? "N/A"}
- Days since last update: ${input.lastUpdateDaysAgo}
- Total updates: ${input.updateCount}
- Timesheet hours logged: ${input.timesheetHours}

Based on this data:
1. Explain why this project has the risk score it does (2-3 sentences)
2. List the top 3 risk factors
3. Suggest 2-3 specific next actions to mitigate risk
4. Rate your confidence in this assessment (low/medium/high)

Respond in JSON format:
{
  "explanation": "...",
  "topRiskFactors": ["...", "...", "..."],
  "nextActions": ["...", "...", "..."],
  "confidence": "low|medium|high"
}`;
}
