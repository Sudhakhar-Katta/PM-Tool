import { z } from "zod";

export const createTimesheetEntrySchema = z.object({
  employeeId: z.string().min(1, "Employee is required"),
  projectId: z.string().min(1, "Project is required"),
  date: z.coerce.date(),
  hours: z.number().min(0).max(24),
  notes: z.string().max(500).optional(),
});

export const updateTimesheetEntrySchema = createTimesheetEntrySchema.partial();

export type CreateTimesheetEntryInput = z.infer<typeof createTimesheetEntrySchema>;
export type UpdateTimesheetEntryInput = z.infer<typeof updateTimesheetEntrySchema>;
