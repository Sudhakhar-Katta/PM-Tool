import { db } from "@/lib/db";
import { callAi } from "../client";
import { buildGoalAlignmentPrompt } from "../prompts/goal-alignment";
import {
  goalAlignmentOutputSchema,
  GoalAlignmentInput,
  GoalAlignmentOutput,
} from "../schemas/goal-alignment";

export async function analyzeGoalAlignment(
  goalId: string,
  organizationId: string
): Promise<GoalAlignmentOutput | null> {
  const goal = await db.monthlyGoal.findFirst({
    where: { id: goalId, organizationId },
    include: {
      ownerTeam: {
        include: {
          projects: {
            include: {
              updates: {
                orderBy: { createdAt: "desc" },
                take: 5,
              },
            },
          },
        },
      },
    },
  });

  if (!goal) {
    throw new Error("Goal not found");
  }

  const input: GoalAlignmentInput = {
    goalTitle: goal.title,
    goalDescription: goal.description || undefined,
    metricTarget: goal.metricTarget || undefined,
    teamName: goal.ownerTeam.name,
    relatedProjects: goal.ownerTeam.projects.map((p) => ({
      name: p.name,
      status: p.status,
      recentUpdates: p.updates.map((u) => u.text.slice(0, 200)),
    })),
  };

  const prompt = buildGoalAlignmentPrompt(input);
  const response = await callAi<GoalAlignmentOutput>({
    organizationId,
    feature: "goal_alignment",
    prompt,
    input,
    maxTokens: 1500,
  });

  if (response.success && response.data) {
    try {
      const result = goalAlignmentOutputSchema.parse(response.data);

      // Update goal with AI insights
      await db.monthlyGoal.update({
        where: { id: goalId },
        data: {
          aiProgressSummary: result.progressSummary,
          aiRiskFlag: result.isAtRisk,
          aiUpdatedAt: new Date(),
        },
      });

      return result;
    } catch (e) {
      console.error("Failed to parse AI response:", e);
    }
  }

  return null;
}
