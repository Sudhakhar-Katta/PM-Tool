"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createTeamSchema, updateTeamSchema, CreateTeamInput, UpdateTeamInput } from "@/lib/validations/team";

export async function getTeams() {
  const session = await requireAuth();
  
  return await db.team.findMany({
    where: { organizationId: session.user.organizationId },
    include: {
      owner: { select: { id: true, name: true } },
      _count: { select: { employees: true, projects: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function getTeam(id: string) {
  const session = await requireAuth();
  
  return await db.team.findFirst({
    where: { id, organizationId: session.user.organizationId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      employees: { orderBy: { name: "asc" } },
      projects: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function createTeam(input: CreateTeamInput) {
  const session = await requireAuth();
  const validated = createTeamSchema.parse(input);

  const team = await db.team.create({
    data: {
      name: validated.name,
      purpose: validated.purpose,
      ownerEmail: validated.ownerEmail || null,
      ownerPhone: validated.ownerPhone || null,
      trelloLink: validated.trelloLink || null,
      tfsLink: validated.tfsLink || null,
      toolsLinks: validated.toolsLinks,
      ownerUserId: session.user.id,
      organizationId: session.user.organizationId,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Team",
      entityId: team.id,
      action: "created",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ name: team.name }),
    },
  });

  revalidatePath("/app/teams");
  return { success: true, data: team };
}

export async function updateTeam(id: string, input: UpdateTeamInput) {
  const session = await requireAuth();
  const validated = updateTeamSchema.parse(input);

  const existing = await db.team.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Team not found");
  }

  const team = await db.team.update({
    where: { id },
    data: {
      ...validated,
      ownerEmail: validated.ownerEmail || null,
      ownerPhone: validated.ownerPhone || null,
      trelloLink: validated.trelloLink || null,
      tfsLink: validated.tfsLink || null,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Team",
      entityId: team.id,
      action: "updated",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ changes: Object.keys(validated) }),
    },
  });

  revalidatePath("/app/teams");
  revalidatePath(`/app/teams/${id}`);
  return { success: true, data: team };
}

export async function deleteTeam(id: string) {
  const session = await requireAuth();

  const existing = await db.team.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Team not found");
  }

  await db.team.delete({ where: { id } });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Team",
      entityId: id,
      action: "deleted",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ name: existing.name }),
    },
  });

  revalidatePath("/app/teams");
  return { success: true };
}

