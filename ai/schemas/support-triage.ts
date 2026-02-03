import { z } from "zod";

export const supportTriageInputSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  existingCategory: z.string().optional(),
  existingPriority: z.string().optional(),
});

export const supportTriageOutputSchema = z.object({
  suggestedCategory: z.enum([
    "BUG",
    "FEATURE_REQUEST",
    "QUESTION",
    "MAINTENANCE",
    "OTHER",
  ]),
  suggestedPriority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  categoryReasoning: z.string(),
  priorityReasoning: z.string(),
  responseDraft: z.string(),
  suggestedTags: z.array(z.string()),
});

export type SupportTriageInput = z.infer<typeof supportTriageInputSchema>;
export type SupportTriageOutput = z.infer<typeof supportTriageOutputSchema>;
