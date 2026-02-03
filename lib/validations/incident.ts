import { z } from "zod";

export const createIncidentSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  system: z.string().min(1, "System is required").max(100),
  severity: z.string(),
  status: z.string().default("INVESTIGATING"),
  startedAt: z.coerce.date(),
  endedAt: z.coerce.date().optional().nullable(),
  impact: z.string().max(2000).optional(),
  rootCause: z.string().max(2000).optional(),
  resolution: z.string().max(2000).optional(),
  // Additional fields from btis Production Downtime
  ticketNumber: z.string().max(100).optional(),
  teamId: z.string().optional().nullable(),
  downtimeHours: z.number().min(0).optional().nullable(),
  impactDollars: z.number().min(0).optional().nullable(),
  impactCategory: z.string().max(100).optional(),
  lobsImpacted: z.string().optional(), // Comma-separated for SQLite
  businessImpact: z.string().max(2000).optional(),
  rcCategory: z.string().max(100).optional(),
  assignedToId: z.string().optional().nullable(),
});

export const updateIncidentSchema = createIncidentSchema.partial();

export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;
export type UpdateIncidentInput = z.infer<typeof updateIncidentSchema>;
