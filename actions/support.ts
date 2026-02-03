"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createSupportTicketSchema, updateSupportTicketSchema, CreateSupportTicketInput, UpdateSupportTicketInput } from "@/lib/validations/support";

export async function getSupportTickets(filters?: { status?: string; priority?: string }) {
  const session = await requireAuth();
  
  return await db.supportTicket.findMany({
    where: {
      organizationId: session.user.organizationId,
      ...(filters?.status && { status: filters.status as any }),
      ...(filters?.priority && { priority: filters.priority as any }),
    },
    include: {
      assignedTo: { select: { id: true, name: true } },
    },
    orderBy: { openedAt: "desc" },
  });
}

export async function getSupportTicket(id: string) {
  const session = await requireAuth();
  
  return await db.supportTicket.findFirst({
    where: { id, organizationId: session.user.organizationId },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function createSupportTicket(input: CreateSupportTicketInput) {
  const session = await requireAuth();
  const validated = createSupportTicketSchema.parse(input);

  const ticket = await db.supportTicket.create({
    data: {
      title: validated.title,
      description: validated.description,
      category: validated.category,
      priority: validated.priority,
      status: validated.status,
      assignedToEmployeeId: validated.assignedToEmployeeId,
      organizationId: session.user.organizationId,
      // Additional fields from btis Production Support
      ticketNumber: validated.ticketNumber,
      severity: validated.severity,
      application: validated.application,
      reportedBy: validated.reportedBy,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "SupportTicket",
      entityId: ticket.id,
      action: "created",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ title: ticket.title, priority: ticket.priority }),
    },
  });

  revalidatePath("/app/support");
  return { success: true, data: ticket };
}

export async function updateSupportTicket(id: string, input: UpdateSupportTicketInput) {
  const session = await requireAuth();
  const validated = updateSupportTicketSchema.parse(input);

  const existing = await db.supportTicket.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Ticket not found");
  }

  // Set closedAt when status changes to closed/resolved
  let closedAt = existing.closedAt;
  if (validated.status === "CLOSED" || validated.status === "RESOLVED") {
    if (!closedAt) closedAt = new Date();
  } else {
    closedAt = null;
  }

  const ticket = await db.supportTicket.update({
    where: { id },
    data: {
      ...validated,
      closedAt,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "SupportTicket",
      entityId: ticket.id,
      action: "updated",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ changes: Object.keys(validated) }),
    },
  });

  revalidatePath("/app/support");
  revalidatePath(`/app/support/${id}`);
  return { success: true, data: ticket };
}

export async function deleteSupportTicket(id: string) {
  const session = await requireAuth();

  const existing = await db.supportTicket.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Ticket not found");
  }

  await db.supportTicket.delete({ where: { id } });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "SupportTicket",
      entityId: id,
      action: "deleted",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ title: existing.title }),
    },
  });

  revalidatePath("/app/support");
  return { success: true };
}

