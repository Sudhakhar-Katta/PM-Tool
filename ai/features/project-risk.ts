import { db } from "@/lib/db";
import { callAi } from "../client";
import { buildProjectRiskPrompt } from "../prompts/project-risk";
import {
  projectRiskOutputSchema,
  ProjectRiskInput,
  ProjectRiskOutput,
} from "../schemas/project-risk";
import { calculateRiskScore, daysUntilDeadline } from "@/lib/utils";
import { differenceInDays } from "date-fns";

export async function analyzeProjectRisk(
  projectId: string,
  organizationId: string
): Promise<{ riskScore: number; aiInsight: ProjectRiskOutput | null }> {
  // Fetch project with related data
  const project = await db.project.findFirst({
    where: { id: projectId, organizationId },
    include: {
      updates: { orderBy: { createdAt: "desc" } },
      timesheetEntries: true,
    },
  });

  if (!project) {
    throw new Error("Project not found");
  }

  const now = new Date();
  const lastUpdate = project.updates[0];
  const lastUpdateDaysAgo = lastUpdate
    ? differenceInDays(now, new Date(lastUpdate.createdAt))
    : 999;

  const totalHours = project.timesheetEntries.reduce((acc, e) => acc + e.hours, 0);

  // Calculate heuristic risk score
  const heuristicRiskScore = calculateRiskScore(
    project.deadline,
    project.status,
    lastUpdateDaysAgo,
    totalHours
  );

  // Prepare input for AI
  const input: ProjectRiskInput = {
    projectName: project.name,
    projectDescription: project.description || undefined,
    status: project.status,
    priority: project.priority,
    deadline: project.deadline?.toISOString() || null,
    daysUntilDeadline: daysUntilDeadline(project.deadline),
    lastUpdateDaysAgo,
    updateCount: project.updates.length,
    timesheetHours: totalHours,
    heuristicRiskScore,
  };

  // Call AI for explanation
  const prompt = buildProjectRiskPrompt(input);
  const response = await callAi<ProjectRiskOutput>({
    organizationId,
    feature: "project_risk",
    prompt,
    input,
  });

  let aiInsight: ProjectRiskOutput | null = null;

  if (response.success && response.data) {
    try {
      aiInsight = projectRiskOutputSchema.parse(response.data);

      // Update project with risk data
      await db.project.update({
        where: { id: projectId },
        data: {
          riskScore: heuristicRiskScore,
          riskExplanation: aiInsight.explanation,
          riskUpdatedAt: new Date(),
        },
      });
    } catch (e) {
      console.error("Failed to parse AI response:", e);
    }
  }

  return { riskScore: heuristicRiskScore, aiInsight };
}
