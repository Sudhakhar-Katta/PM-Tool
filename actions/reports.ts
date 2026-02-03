"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createReportLinkSchema, updateReportLinkSchema, CreateReportLinkInput, UpdateReportLinkInput } from "@/lib/validations/report";

export async function getReportLinks() {
  const session = await requireAuth();
  
  return await db.reportLink.findMany({
    where: { organizationId: session.user.organizationId },
    orderBy: [{ stream: "asc" }, { title: "asc" }],
  });
}

export async function createReportLink(input: CreateReportLinkInput) {
  const session = await requireAuth();
  const validated = createReportLinkSchema.parse(input);

  const report = await db.reportLink.create({
    data: {
      title: validated.title,
      url: validated.url,
      description: validated.description,
      category: validated.category,
      organizationId: session.user.organizationId,
      // Additional fields from btis
      stream: validated.stream,
      workspace: validated.workspace,
      pages: validated.pages,
      sources: validated.sources || null,
      schemaName: validated.schemaName,
      schedule: validated.schedule,
      frequency: validated.frequency,
      lob: validated.lob,
      stakeholder: validated.stakeholder,
      isActive: validated.isActive ?? true,
    },
  });

  revalidatePath("/app/reports");
  return { success: true, data: report };
}

export async function updateReportLink(id: string, input: UpdateReportLinkInput) {
  const session = await requireAuth();
  const validated = updateReportLinkSchema.parse(input);

  const existing = await db.reportLink.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Report not found");
  }

  const report = await db.reportLink.update({
    where: { id },
    data: validated,
  });

  revalidatePath("/app/reports");
  return { success: true, data: report };
}

export async function deleteReportLink(id: string) {
  const session = await requireAuth();

  const existing = await db.reportLink.findFirst({
    where: { id, organizationId: session.user.organizationId },
  });

  if (!existing) {
    throw new Error("Report not found");
  }

  await db.reportLink.delete({ where: { id } });

  revalidatePath("/app/reports");
  return { success: true };
}

