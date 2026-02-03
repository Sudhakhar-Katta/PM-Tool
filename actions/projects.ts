"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import {
  createProjectSchema,
  updateProjectSchema,
  createProjectUpdateSchema,
  CreateProjectInput,
  UpdateProjectInput,
  CreateProjectUpdateInput,
} from "@/lib/validations/project";

export async function getProjects(filters?: { status?: string; priority?: string; teamId?: string }) {
  const session = await requireAuth();
  
  return await db.project.findMany({
    where: {
      organizationId: session.user.organizationId,
      ...(filters?.status && { status: filters.status as any }),
      ...(filters?.priority && { priority: filters.priority as any }),
      ...(filters?.teamId && { teamId: filters.teamId }),
    },
    include: {
      team: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true } },
      _count: { select: { updates: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getProject(id: string) {
  const session = await requireAuth();
  
  return await db.project.findFirst({
    where: { id, organizationId: session.user.organizationId },
    include: {
      team: true,
      owner: true,
      updates: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { id: true, name: true } } },
      },
      timesheetEntries: {
        orderBy: { date: "desc" },
        take: 50,
        include: { employee: { select: { id: true, name: true } } },
      },
    },
  });
}

export async function createProject(input: CreateProjectInput) {
  const session = await requireAuth();
  const validated = createProjectSchema.parse(input);

  // Verify team belongs to org
  const team = await db.team.findFirst({
    where: { id: validated.teamId, organizationId: session.user.organizationId },
  });

  if (!team) {
    throw new Error("Team not found");
  }

  const project = await db.project.create({
    data: {
      ...validated,
      organizationId: session.user.organizationId,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Project",
      entityId: project.id,
      action: "created",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ name: project.name }),
    },
  });

  revalidatePath("/app/projects");
  return { success: true, data: project };
}

export async function updateProject(id: string, input: UpdateProjectInput) {
  const session = await requireAuth();
  const validated = updateProjectSchema.parse(input);

  const existing = await db.project.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Project not found");
  }

  const project = await db.project.update({
    where: { id },
    data: validated,
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Project",
      entityId: project.id,
      action: "updated",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ changes: Object.keys(validated) }),
    },
  });

  revalidatePath("/app/projects");
  revalidatePath(`/app/projects/${id}`);
  return { success: true, data: project };
}

export async function deleteProject(id: string) {
  const session = await requireAuth();

  const existing = await db.project.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Project not found");
  }

  await db.project.delete({ where: { id } });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Project",
      entityId: id,
      action: "deleted",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ name: existing.name }),
    },
  });

  revalidatePath("/app/projects");
  return { success: true };
}

export async function addProjectUpdate(input: CreateProjectUpdateInput) {
  const session = await requireAuth();
  const validated = createProjectUpdateSchema.parse(input);

  // Verify project belongs to org
  const project = await db.project.findFirst({
    where: { id: validated.projectId, organizationId: session.user.organizationId },
  });

  if (!project) {
    throw new Error("Project not found");
  }

  const update = await db.projectUpdate.create({
    data: {
      ...validated,
      authorUserId: session.user.id,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "ProjectUpdate",
      entityId: update.id,
      action: "created",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ projectId: project.id, projectName: project.name }),
    },
  });

  revalidatePath(`/app/projects/${validated.projectId}`);
  return { success: true, data: update };
}

