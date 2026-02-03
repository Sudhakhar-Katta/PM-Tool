import { z } from "zod";

export const createTeamSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  purpose: z.string().max(500).optional(),
  toolsLinks: z.string().optional(), // JSON string for SQLite
  // Additional fields from btis Teams
  ownerEmail: z.string().email().optional().or(z.literal("")),
  ownerPhone: z.string().max(50).optional(),
  trelloLink: z.string().url().optional().or(z.literal("")),
  tfsLink: z.string().url().optional().or(z.literal("")),
});

export const updateTeamSchema = createTeamSchema.partial();

export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export type UpdateTeamInput = z.infer<typeof updateTeamSchema>;
