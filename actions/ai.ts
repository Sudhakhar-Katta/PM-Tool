"use server";

import { requireAuth } from "@/lib/auth";
import { analyzeProjectRisk } from "@/ai/features/project-risk";
import { getIncidentSummary } from "@/ai/features/incident-summary";
import { triageSupportTicket } from "@/ai/features/support-triage";
import { analyzeGoalAlignment } from "@/ai/features/goal-alignment";
import { db } from "@/lib/db";

export async function runProjectRiskAnalysis(projectId: string) {
  const session = await requireAuth();
  
  try {
    const result = await analyzeProjectRisk(projectId, session.user.organizationId);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function runIncidentSummary(days: number = 30) {
  const session = await requireAuth();
  
  try {
    const result = await getIncidentSummary(session.user.organizationId, days);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function runSupportTriage(ticketId: string) {
  const session = await requireAuth();
  
  try {
    const result = await triageSupportTicket(ticketId, session.user.organizationId);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function runGoalAlignment(goalId: string) {
  const session = await requireAuth();
  
  try {
    const result = await analyzeGoalAlignment(goalId, session.user.organizationId);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getAiInsights() {
  const session = await requireAuth();
  const orgId = session.user.organizationId;

  // Get recent AI runs for insights
  const [recentRuns, atRiskProjects, atRiskGoals] = await Promise.all([
    db.aiRun.findMany({
      where: { organizationId: orgId, error: null },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    db.project.findMany({
      where: {
        organizationId: orgId,
        riskScore: { gte: 50 },
        status: { in: ["PLANNING", "IN_PROGRESS", "ON_HOLD"] },
      },
      orderBy: { riskScore: "desc" },
      take: 5,
      include: { team: { select: { name: true } } },
    }),
    db.monthlyGoal.findMany({
      where: {
        organizationId: orgId,
        aiRiskFlag: true,
      },
      include: { ownerTeam: { select: { name: true } } },
    }),
  ]);

  return {
    recentRuns,
    atRiskProjects,
    atRiskGoals,
  };
}

