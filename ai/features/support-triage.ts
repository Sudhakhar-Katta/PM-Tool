import { db } from "@/lib/db";
import { callAi } from "../client";
import { buildSupportTriagePrompt } from "../prompts/support-triage";
import {
  supportTriageOutputSchema,
  SupportTriageInput,
  SupportTriageOutput,
} from "../schemas/support-triage";

export async function triageSupportTicket(
  ticketId: string,
  organizationId: string
): Promise<SupportTriageOutput | null> {
  const ticket = await db.supportTicket.findFirst({
    where: { id: ticketId, organizationId },
  });

  if (!ticket) {
    throw new Error("Ticket not found");
  }

  const input: SupportTriageInput = {
    title: ticket.title,
    description: ticket.description || undefined,
    existingCategory: ticket.category || undefined,
    existingPriority: ticket.priority || undefined,
  };

  const prompt = buildSupportTriagePrompt(input);
  const response = await callAi<SupportTriageOutput>({
    organizationId,
    feature: "support_triage",
    prompt,
    input,
  });

  if (response.success && response.data) {
    try {
      const result = supportTriageOutputSchema.parse(response.data);

      // Update ticket with AI suggestions
      await db.supportTicket.update({
        where: { id: ticketId },
        data: {
          aiSuggestedCategory: result.suggestedCategory,
          aiSuggestedPriority: result.suggestedPriority,
          aiResponseDraft: result.responseDraft,
          aiTriagedAt: new Date(),
        },
      });

      return result;
    } catch (e) {
      console.error("Failed to parse AI response:", e);
    }
  }

  return null;
}
