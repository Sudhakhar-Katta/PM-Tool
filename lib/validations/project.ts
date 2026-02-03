import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().max(2000).optional(),
  status: z.string().default("PLANNING"),
  priority: z.string().default("MEDIUM"),
  teamId: z.string().min(1, "Team is required"),
  ownerEmployeeId: z.string().optional().nullable(),
  deadline: z.coerce.date().optional().nullable(),
  startDate: z.coerce.date().optional().nullable(),
  // Additional fields from btis
  requestedDate: z.coerce.date().optional().nullable(),
  effortHours: z.number().min(0).optional().nullable(),
  requestedById: z.string().optional().nullable(),
  comments: z.string().max(5000).optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const createProjectUpdateSchema = z.object({
  projectId: z.string().min(1),
  text: z.string().min(1, "Update text is required").max(5000),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type CreateProjectUpdateInput = z.infer<typeof createProjectUpdateSchema>;
