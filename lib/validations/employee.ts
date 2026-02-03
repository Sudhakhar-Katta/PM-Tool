import { z } from "zod";

export const createEmployeeSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  title: z.string().min(1, "Title is required").max(100),
  teamId: z.string().min(1, "Team is required"),
  startDate: z.coerce.date(),
  status: z.string().default("ACTIVE"),
  capacityHoursPerWeek: z.number().min(0).max(168).default(40),
  // Additional fields from btis
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  personalEmail: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(50).optional(),
  vendor: z.string().max(100).optional(),
  employeeType: z.string().max(50).optional(),
  softwareSkills: z.string().optional(), // Comma-separated for SQLite
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
