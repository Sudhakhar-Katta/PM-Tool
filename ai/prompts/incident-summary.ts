import { IncidentSummaryInput } from "../schemas/incident-summary";

export function buildIncidentSummaryPrompt(input: IncidentSummaryInput): string {
  const incidentList = input.incidents
    .map(
      (i, idx) =>
        `${idx + 1}. [${i.severity}] ${i.title} - System: ${i.system}, Status: ${i.status}, Duration: ${
          i.durationMinutes ? `${i.durationMinutes}min` : "Ongoing"
        }${i.rootCause ? `, Root Cause: ${i.rootCause}` : ""}`
    )
    .join("\n");

  return `Analyze the following incidents from the ${input.period} and provide a summary with pattern detection.

INCIDENTS (${input.incidents.length} total):
${incidentList || "No incidents in this period."}

Provide:
1. A 2-3 sentence executive summary
2. Total count and average duration
3. Systems affected
4. Severity breakdown (SEV1-4)
5. Any patterns you notice (recurring systems, times, causes)
6. 2-3 actionable recommendations

Respond in JSON format:
{
  "summary": "...",
  "totalIncidents": number,
  "avgDurationMinutes": number|null,
  "systemsAffected": ["..."],
  "severityBreakdown": {"sev1": 0, "sev2": 0, "sev3": 0, "sev4": 0},
  "patterns": ["..."],
  "recommendations": ["..."]
}`;
}
