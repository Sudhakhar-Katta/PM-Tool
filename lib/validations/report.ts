import { z } from "zod";

export const createReportLinkSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  url: z.string().url("Invalid URL"),
  description: z.string().max(500).optional(),
  category: z.string().max(100).optional(),
  // Additional fields from btis Power BI Reports
  stream: z.string().max(100).optional(),
  workspace: z.string().max(100).optional(),
  pages: z.number().min(0).optional().nullable(),
  sources: z.string().optional(), // Comma-separated for SQLite
  schemaName: z.string().max(100).optional(),
  schedule: z.string().max(100).optional(),
  frequency: z.string().max(50).optional(),
  lob: z.string().max(100).optional(),
  stakeholder: z.string().max(100).optional(),
  isActive: z.boolean().default(true),
});

export const updateReportLinkSchema = createReportLinkSchema.partial();

export type CreateReportLinkInput = z.infer<typeof createReportLinkSchema>;
export type UpdateReportLinkInput = z.infer<typeof updateReportLinkSchema>;
