import { z } from "zod";

export const goalAlignmentInputSchema = z.object({
  goalTitle: z.string(),
  goalDescription: z.string().optional(),
  metricTarget: z.string().optional(),
  teamName: z.string(),
  relatedProjects: z.array(
    z.object({
      name: z.string(),
      status: z.string(),
      recentUpdates: z.array(z.string()),
    })
  ),
});

export const goalAlignmentOutputSchema = z.object({
  progressSummary: z.string(),
  alignmentScore: z.number().min(0).max(100),
  isAtRisk: z.boolean(),
  riskFactors: z.array(z.string()),
  positiveSignals: z.array(z.string()),
  recommendations: z.array(z.string()),
});

export type GoalAlignmentInput = z.infer<typeof goalAlignmentInputSchema>;
export type GoalAlignmentOutput = z.infer<typeof goalAlignmentOutputSchema>;
