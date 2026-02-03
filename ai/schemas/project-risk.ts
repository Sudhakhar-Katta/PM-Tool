import { z } from "zod";

export const projectRiskInputSchema = z.object({
  projectName: z.string(),
  projectDescription: z.string().optional(),
  status: z.string(),
  priority: z.string(),
  deadline: z.string().nullable(),
  daysUntilDeadline: z.number().nullable(),
  lastUpdateDaysAgo: z.number(),
  updateCount: z.number(),
  timesheetHours: z.number(),
  heuristicRiskScore: z.number(),
});

export const projectRiskOutputSchema = z.object({
  explanation: z.string(),
  topRiskFactors: z.array(z.string()),
  nextActions: z.array(z.string()),
  confidence: z.enum(["low", "medium", "high"]),
});

export type ProjectRiskInput = z.infer<typeof projectRiskInputSchema>;
export type ProjectRiskOutput = z.infer<typeof projectRiskOutputSchema>;
