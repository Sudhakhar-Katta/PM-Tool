"use server";

import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { calculateRiskScore, calculateMTTR } from "@/lib/utils";
import { differenceInDays } from "date-fns";

export async function getDashboardData() {
  const session = await requireAuth();
  const orgId = session.user.organizationId;
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Parallel queries for dashboard data
  const [
    projects,
    incidents7Days,
    incidents30Days,
    openTickets,
    goals,
    employees,
    timesheetEntries,
  ] = await Promise.all([
    // Active projects with risk data
    db.project.findMany({
      where: {
        organizationId: orgId,
        status: { in: ["PLANNING", "IN_PROGRESS", "ON_HOLD"] },
      },
      include: {
        updates: { orderBy: { createdAt: "desc" }, take: 1 },
        team: { select: { name: true } },
        _count: { select: { timesheetEntries: true } },
      },
    }),
    
    // Incidents last 7 days
    db.incident.findMany({
      where: {
        organizationId: orgId,
        startedAt: { gte: sevenDaysAgo },
      },
    }),
    
    // Incidents last 30 days
    db.incident.findMany({
      where: {
        organizationId: orgId,
        startedAt: { gte: thirtyDaysAgo },
      },
    }),
    
    // Open support tickets
    db.supportTicket.findMany({
      where: {
        organizationId: orgId,
        status: { in: ["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER"] },
      },
    }),
    
    // Current month goals
    db.monthlyGoal.findMany({
      where: {
        organizationId: orgId,
        month: {
          gte: new Date(now.getFullYear(), now.getMonth(), 1),
          lt: new Date(now.getFullYear(), now.getMonth() + 1, 1),
        },
      },
      include: { ownerTeam: { select: { name: true } } },
    }),
    
    // Employees for capacity
    db.employee.findMany({
      where: {
        organizationId: orgId,
        status: "ACTIVE",
      },
      select: { id: true, capacityHoursPerWeek: true },
    }),
    
    // This week's timesheet entries
    db.timesheetEntry.findMany({
      where: {
        organizationId: orgId,
        date: { gte: sevenDaysAgo },
      },
    }),
  ]);

  // Calculate project risk scores
  const projectsWithRisk = projects.map((project) => {
    const lastUpdateDaysAgo = project.updates[0]
      ? differenceInDays(now, new Date(project.updates[0].createdAt))
      : 999;
    
    const riskScore = calculateRiskScore(
      project.deadline,
      project.status,
      lastUpdateDaysAgo,
      project._count.timesheetEntries * 10 // Rough estimate
    );

    return {
      ...project,
      riskScore,
    };
  });

  // Top 5 at-risk projects
  const projectsAtRisk = projectsWithRisk
    .filter((p) => p.riskScore > 30)
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 5);

  // Incident metrics
  const mttr7Days = calculateMTTR(incidents7Days);
  const mttr30Days = calculateMTTR(incidents30Days);

  // Support backlog by priority
  const supportByPriority = {
    urgent: openTickets.filter((t) => t.priority === "URGENT").length,
    high: openTickets.filter((t) => t.priority === "HIGH").length,
    medium: openTickets.filter((t) => t.priority === "MEDIUM").length,
    low: openTickets.filter((t) => t.priority === "LOW").length,
  };

  // Team capacity
  const totalCapacity = employees.reduce((acc, e) => acc + e.capacityHoursPerWeek, 0);
  const hoursLogged = timesheetEntries.reduce((acc, e) => acc + e.hours, 0);

  // Goals at risk
  const goalsAtRisk = goals.filter(
    (g) => g.status === "AT_RISK" || g.status === "NOT_STARTED"
  );

  return {
    projectsAtRisk,
    incidents: {
      last7Days: incidents7Days.length,
      last30Days: incidents30Days.length,
      mttr7Days,
      mttr30Days,
    },
    support: {
      total: openTickets.length,
      byPriority: supportByPriority,
    },
    capacity: {
      total: totalCapacity,
      used: hoursLogged,
      percentage: totalCapacity > 0 ? Math.round((hoursLogged / totalCapacity) * 100) : 0,
    },
    goals: {
      total: goals.length,
      atRisk: goalsAtRisk.length,
      list: goalsAtRisk,
    },
  };
}

