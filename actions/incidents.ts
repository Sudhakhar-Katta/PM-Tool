"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createIncidentSchema, updateIncidentSchema, CreateIncidentInput, UpdateIncidentInput } from "@/lib/validations/incident";

export async function getIncidents(filters?: { severity?: string; status?: string }) {
  const session = await requireAuth();
  
  return await db.incident.findMany({
    where: {
      organizationId: session.user.organizationId,
      ...(filters?.severity && { severity: filters.severity as any }),
      ...(filters?.status && { status: filters.status as any }),
    },
    include: {
      team: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true } },
    },
    orderBy: { startedAt: "desc" },
  });
}

export async function getIncident(id: string) {
  const session = await requireAuth();
  
  return await db.incident.findFirst({
    where: { id, organizationId: session.user.organizationId },
    include: {
      team: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true } },
    },
  });
}

export async function createIncident(input: CreateIncidentInput) {
  const session = await requireAuth();
  const validated = createIncidentSchema.parse(input);

  const incident = await db.incident.create({
    data: {
      title: validated.title,
      system: validated.system,
      severity: validated.severity,
      status: validated.status,
      startedAt: validated.startedAt,
      endedAt: validated.endedAt,
      impact: validated.impact,
      rootCause: validated.rootCause,
      resolution: validated.resolution,
      organizationId: session.user.organizationId,
      // Additional fields from btis Production Downtime
      ticketNumber: validated.ticketNumber,
      teamId: validated.teamId,
      downtimeHours: validated.downtimeHours,
      impactDollars: validated.impactDollars,
      impactCategory: validated.impactCategory,
      lobsImpacted: validated.lobsImpacted || null,
      businessImpact: validated.businessImpact,
      rcCategory: validated.rcCategory,
      assignedToId: validated.assignedToId,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Incident",
      entityId: incident.id,
      action: "created",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ title: incident.title, severity: incident.severity }),
    },
  });

  revalidatePath("/app/incidents");
  return { success: true, data: incident };
}

export async function updateIncident(id: string, input: UpdateIncidentInput) {
  const session = await requireAuth();
  const validated = updateIncidentSchema.parse(input);

  const existing = await db.incident.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Incident not found");
  }

  const incident = await db.incident.update({
    where: { id },
    data: validated,
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Incident",
      entityId: incident.id,
      action: "updated",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ changes: Object.keys(validated) }),
    },
  });

  revalidatePath("/app/incidents");
  revalidatePath(`/app/incidents/${id}`);
  return { success: true, data: incident };
}

export async function deleteIncident(id: string) {
  const session = await requireAuth();

  const existing = await db.incident.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Incident not found");
  }

  await db.incident.delete({ where: { id } });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Incident",
      entityId: id,
      action: "deleted",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ title: existing.title }),
    },
  });

  revalidatePath("/app/incidents");
  return { success: true };
}

