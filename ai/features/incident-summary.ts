import { db } from "@/lib/db";
import { callAi } from "../client";
import { buildIncidentSummaryPrompt } from "../prompts/incident-summary";
import {
  incidentSummaryOutputSchema,
  IncidentSummaryInput,
  IncidentSummaryOutput,
} from "../schemas/incident-summary";
import { differenceInMinutes } from "date-fns";

export async function getIncidentSummary(
  organizationId: string,
  days: number = 30
): Promise<IncidentSummaryOutput | null> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const incidents = await db.incident.findMany({
    where: {
      organizationId,
      startedAt: { gte: startDate },
    },
    orderBy: { startedAt: "desc" },
  });

  const input: IncidentSummaryInput = {
    period: `last ${days} days`,
    incidents: incidents.map((i) => ({
      title: i.title,
      system: i.system,
      severity: i.severity,
      status: i.status,
      durationMinutes: i.endedAt
        ? differenceInMinutes(new Date(i.endedAt), new Date(i.startedAt))
        : null,
      impact: i.impact || undefined,
      rootCause: i.rootCause || undefined,
    })),
  };

  const prompt = buildIncidentSummaryPrompt(input);
  const response = await callAi<IncidentSummaryOutput>({
    organizationId,
    feature: "incident_summary",
    prompt,
    input,
    maxTokens: 1500,
  });

  if (response.success && response.data) {
    try {
      return incidentSummaryOutputSchema.parse(response.data);
    } catch (e) {
      console.error("Failed to parse AI response:", e);
    }
  }

  return null;
}
