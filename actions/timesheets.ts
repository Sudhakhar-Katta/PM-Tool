"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createTimesheetEntrySchema, updateTimesheetEntrySchema, CreateTimesheetEntryInput, UpdateTimesheetEntryInput } from "@/lib/validations/timesheet";
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";

export async function getTimesheetEntries(filters?: { employeeId?: string; projectId?: string; startDate?: Date; endDate?: Date }) {
  const session = await requireAuth();
  
  return await db.timesheetEntry.findMany({
    where: {
      organizationId: session.user.organizationId,
      ...(filters?.employeeId && { employeeId: filters.employeeId }),
      ...(filters?.projectId && { projectId: filters.projectId }),
      ...(filters?.startDate && filters?.endDate && {
        date: { gte: filters.startDate, lte: filters.endDate },
      }),
    },
    include: {
      employee: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { date: "desc" },
  });
}

export async function getTimesheetSummary(date: Date = new Date()) {
  const session = await requireAuth();
  const weekStart = startOfWeek(date, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);

  const [weeklyEntries, monthlyEntries, byProject] = await Promise.all([
    db.timesheetEntry.aggregate({
      where: {
        organizationId: session.user.organizationId,
        date: { gte: weekStart, lte: weekEnd },
      },
      _sum: { hours: true },
    }),
    db.timesheetEntry.aggregate({
      where: {
        organizationId: session.user.organizationId,
        date: { gte: monthStart, lte: monthEnd },
      },
      _sum: { hours: true },
    }),
    db.timesheetEntry.groupBy({
      by: ["projectId"],
      where: {
        organizationId: session.user.organizationId,
        date: { gte: monthStart, lte: monthEnd },
      },
      _sum: { hours: true },
    }),
  ]);

  return {
    weeklyHours: weeklyEntries._sum.hours || 0,
    monthlyHours: monthlyEntries._sum.hours || 0,
    byProject,
  };
}

export async function createTimesheetEntry(input: CreateTimesheetEntryInput) {
  const session = await requireAuth();
  const validated = createTimesheetEntrySchema.parse(input);

  // Verify employee and project belong to org
  const [employee, project] = await Promise.all([
    db.employee.findFirst({
      where: { id: validated.employeeId, organizationId: session.user.organizationId },
    }),
    db.project.findFirst({
      where: { id: validated.projectId, organizationId: session.user.organizationId },
    }),
  ]);

  if (!employee) throw new Error("Employee not found");
  if (!project) throw new Error("Project not found");

  const entry = await db.timesheetEntry.create({
    data: {
      ...validated,
      organizationId: session.user.organizationId,
    },
  });

  revalidatePath("/app/timesheets");
  return { success: true, data: entry };
}

export async function updateTimesheetEntry(id: string, input: UpdateTimesheetEntryInput) {
  const session = await requireAuth();
  const validated = updateTimesheetEntrySchema.parse(input);

  const existing = await db.timesheetEntry.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Entry not found");
  }

  const entry = await db.timesheetEntry.update({
    where: { id },
    data: validated,
  });

  revalidatePath("/app/timesheets");
  return { success: true, data: entry };
}

export async function deleteTimesheetEntry(id: string) {
  const session = await requireAuth();

  const existing = await db.timesheetEntry.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Entry not found");
  }

  await db.timesheetEntry.delete({ where: { id } });

  revalidatePath("/app/timesheets");
  return { success: true };
}

