import { z } from "zod";

export const createGoalSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional(),
  month: z.coerce.date(),
  metricTarget: z.string().max(200).optional(),
  metricActual: z.string().max(200).optional(),
  status: z.string().optional().default("NOT_STARTED"),
  ownerTeamId: z.string().min(1, "Owner team is required"),
  // Additional fields from btis Monthly Goals
  area: z.string().max(100).optional(),
  priority: z.number().min(1).max(10).optional().nullable(),
  baName: z.string().max(100).optional(),
  projectId: z.string().optional().nullable(),
  adoNumber: z.string().max(100).optional(),
  beforePercent: z.number().min(0).max(100).optional().nullable(),
  afterPercent: z.number().min(0).max(100).optional().nullable(),
  qaGoals: z.string().max(1000).optional(),
});

export const updateGoalSchema = createGoalSchema.partial();

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
