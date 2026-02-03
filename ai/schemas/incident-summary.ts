import { z } from "zod";

export const incidentSummaryInputSchema = z.object({
  incidents: z.array(
    z.object({
      title: z.string(),
      system: z.string(),
      severity: z.string(),
      status: z.string(),
      durationMinutes: z.number().nullable(),
      impact: z.string().optional(),
      rootCause: z.string().optional(),
    })
  ),
  period: z.string(),
});

export const incidentSummaryOutputSchema = z.object({
  summary: z.string(),
  totalIncidents: z.number(),
  avgDurationMinutes: z.number().nullable(),
  systemsAffected: z.array(z.string()),
  severityBreakdown: z.object({
    sev1: z.number(),
    sev2: z.number(),
    sev3: z.number(),
    sev4: z.number(),
  }),
  patterns: z.array(z.string()),
  recommendations: z.array(z.string()),
});

export type IncidentSummaryInput = z.infer<typeof incidentSummaryInputSchema>;
export type IncidentSummaryOutput = z.infer<typeof incidentSummaryOutputSchema>;
