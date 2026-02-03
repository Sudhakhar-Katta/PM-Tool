import { SupportTriageInput } from "../schemas/support-triage";

export function buildSupportTriagePrompt(input: SupportTriageInput): string {
  return `Analyze this support ticket and suggest categorization, priority, and a response draft.

TICKET:
Title: ${input.title}
Description: ${input.description || "No description provided"}
${input.existingCategory ? `Current Category: ${input.existingCategory}` : ""}
${input.existingPriority ? `Current Priority: ${input.existingPriority}` : ""}

Tasks:
1. Suggest the most appropriate category (BUG, FEATURE_REQUEST, QUESTION, MAINTENANCE, OTHER)
2. Suggest priority level (LOW, MEDIUM, HIGH, URGENT)
3. Explain your category and priority reasoning briefly
4. Draft a helpful initial response (2-3 sentences)
5. Suggest relevant tags

Respond in JSON format:
{
  "suggestedCategory": "BUG|FEATURE_REQUEST|QUESTION|MAINTENANCE|OTHER",
  "suggestedPriority": "LOW|MEDIUM|HIGH|URGENT",
  "categoryReasoning": "...",
  "priorityReasoning": "...",
  "responseDraft": "...",
  "suggestedTags": ["...", "..."]
}`;
}
