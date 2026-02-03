"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createEmployeeSchema, updateEmployeeSchema, CreateEmployeeInput, UpdateEmployeeInput } from "@/lib/validations/employee";

export async function getEmployees(filters?: { teamId?: string; status?: string }) {
  const session = await requireAuth();
  
  return await db.employee.findMany({
    where: {
      organizationId: session.user.organizationId,
      ...(filters?.teamId && { teamId: filters.teamId }),
      ...(filters?.status && { status: filters.status as any }),
    },
    include: {
      team: { select: { id: true, name: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function getEmployee(id: string) {
  const session = await requireAuth();
  
  return await db.employee.findFirst({
    where: { id, organizationId: session.user.organizationId },
    include: {
      team: { select: { id: true, name: true } },
      projectsOwned: { orderBy: { createdAt: "desc" } },
      timesheetEntries: {
        orderBy: { date: "desc" },
        take: 20,
        include: { project: { select: { id: true, name: true } } },
      },
    },
  });
}

export async function createEmployee(input: CreateEmployeeInput) {
  const session = await requireAuth();
  const validated = createEmployeeSchema.parse(input);

  // Verify team belongs to org
  const team = await db.team.findFirst({
    where: { id: validated.teamId, organizationId: session.user.organizationId },
  });

  if (!team) {
    throw new Error("Team not found");
  }

  const employee = await db.employee.create({
    data: {
      name: validated.name,
      email: validated.email,
      title: validated.title,
      startDate: validated.startDate,
      status: validated.status,
      capacityHoursPerWeek: validated.capacityHoursPerWeek,
      teamId: validated.teamId,
      organizationId: session.user.organizationId,
      // Additional fields from btis
      city: validated.city,
      state: validated.state,
      country: validated.country,
      personalEmail: validated.personalEmail || null,
      phone: validated.phone,
      vendor: validated.vendor,
      employeeType: validated.employeeType,
      softwareSkills: validated.softwareSkills || null,
    },
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Employee",
      entityId: employee.id,
      action: "created",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ name: employee.name, email: employee.email }),
    },
  });

  revalidatePath("/app/employees");
  return { success: true, data: employee };
}

export async function updateEmployee(id: string, input: UpdateEmployeeInput) {
  const session = await requireAuth();
  const validated = updateEmployeeSchema.parse(input);

  const existing = await db.employee.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Employee not found");
  }

  const employee = await db.employee.update({
    where: { id },
    data: validated,
  });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Employee",
      entityId: employee.id,
      action: "updated",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ changes: Object.keys(validated) }),
    },
  });

  revalidatePath("/app/employees");
  revalidatePath(`/app/employees/${id}`);
  return { success: true, data: employee };
}

export async function deleteEmployee(id: string) {
  const session = await requireAuth();

  const existing = await db.employee.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Employee not found");
  }

  await db.employee.delete({ where: { id } });

  // Log activity
  await db.activityLog.create({
    data: {
      entityType: "Employee",
      entityId: id,
      action: "deleted",
      actorUserId: session.user.id,
      organizationId: session.user.organizationId,
      metadata: JSON.stringify({ name: existing.name }),
    },
  });

  revalidatePath("/app/employees");
  return { success: true };
}

