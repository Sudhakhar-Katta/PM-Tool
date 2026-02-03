import { z } from "zod";

export const createSupportTicketSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(5000).optional(),
  category: z.string().default("OTHER"),
  priority: z.string().default("MEDIUM"),
  status: z.string().default("OPEN"),
  assignedToEmployeeId: z.string().optional().nullable(),
  // Additional fields from btis Production Support
  ticketNumber: z.string().max(100).optional(),
  severity: z.string().optional().nullable(),
  application: z.string().max(100).optional(),
  reportedBy: z.string().max(100).optional(),
});

export const updateSupportTicketSchema = createSupportTicketSchema.partial();

export type CreateSupportTicketInput = z.infer<typeof createSupportTicketSchema>;
export type UpdateSupportTicketInput = z.infer<typeof updateSupportTicketSchema>;
