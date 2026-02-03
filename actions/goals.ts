"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createGoalSchema, updateGoalSchema, CreateGoalInput, UpdateGoalInput } from "@/lib/validations/goal";

export async function getGoals(filters?: { status?: string; month?: Date }) {
  const session = await requireAuth();
  
  return await db.monthlyGoal.findMany({
    where: {
      organizationId: session.user.organizationId,
      ...(filters?.status && { status: filters.status as any }),
      ...(filters?.month && { month: filters.month }),
    },
    include: {
      ownerTeam: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: [{ month: "desc" }, { priority: "asc" }, { createdAt: "desc" }],
  });
}

export async function getGoal(id: string) {
  const session = await requireAuth();
  
  return await db.monthlyGoal.findFirst({
    where: { id, organizationId: session.user.organizationId },
    include: {
      ownerTeam: {
        include: {
          projects: {
            orderBy: { createdAt: "desc" },
            take: 10,
          },
        },
      },
      project: true,
    },
  });
}

export async function createGoal(input: CreateGoalInput) {
  const session = await requireAuth();
  const validated = createGoalSchema.parse(input);

  // Verify team belongs to org
  const team = await db.team.findFirst({
    where: { id: validated.ownerTeamId, organizationId: session.user.organizationId },
  });

  if (!team) {
    throw new Error("Team not found");
  }

  const goal = await db.monthlyGoal.create({
    data: {
      title: validated.title,
      description: validated.description,
      month: validated.month,
      metricTarget: validated.metricTarget,
      metricActual: validated.metricActual,
      status: validated.status,
      ownerTeamId: validated.ownerTeamId,
      organizationId: session.user.organizationId,
      // Additional fields from btis
      area: validated.area,
      priority: validated.priority,
      baName: validated.baName,
      projectId: validated.projectId,
      adoNumber: validated.adoNumber,
      beforePercent: validated.beforePercent,
      afterPercent: validated.afterPercent,
      qaGoals: validated.qaGoals,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "MonthlyGoal",
      entityId: goal.id,
      action: "created",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ title: goal.title }),
    },
  });

  revalidatePath("/app/goals");
  return { success: true, data: goal };
}

export async function updateGoal(id: string, input: UpdateGoalInput) {
  const session = await requireAuth();
  const validated = updateGoalSchema.parse(input);

  const existing = await db.monthlyGoal.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Goal not found");
  }

  const goal = await db.monthlyGoal.update({
    where: { id },
    data: validated,
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "MonthlyGoal",
      entityId: goal.id,
      action: "updated",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ changes: Object.keys(validated) }),
    },
  });

  revalidatePath("/app/goals");
  revalidatePath(`/app/goals/${id}`);
  return { success: true, data: goal };
}

export async function deleteGoal(id: string) {
  const session = await requireAuth();

  const existing = await db.monthlyGoal.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Goal not found");
  }

  await db.monthlyGoal.delete({ where: { id } });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "MonthlyGoal",
      entityId: id,
      action: "deleted",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ title: existing.title }),
    },
  });

  revalidatePath("/app/goals");
  return { success: true };
}

