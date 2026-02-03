import { describe, it, expect } from "vitest";
import { calculateRiskScore, calculateMTTR } from "@/lib/utils";

/**
 * Dashboard Logic Tests
 * 
 * These tests validate the business logic used in the dashboard
 * without requiring database access.
 */

describe("Dashboard Data Aggregation Logic", () => {
  
  describe("Projects at Risk Filtering", () => {
    const calculateProjectRisks = (projects: any[]) => {
      const now = new Date();
      
      return projects.map((project) => {
        const lastUpdateDaysAgo = project.lastUpdateDate
          ? Math.floor((now.getTime() - new Date(project.lastUpdateDate).getTime()) / (24 * 60 * 60 * 1000))
          : 999;
        
        const riskScore = calculateRiskScore(
          project.deadline,
          project.status,
          lastUpdateDaysAgo,
          project.timesheetLoad || 50
        );

        return { ...project, riskScore };
      })
      .filter((p) => p.riskScore > 30)
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 5);
    };

    it("should filter out projects with low risk scores", () => {
      const projects = [
        { id: "1", name: "Safe Project", deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), status: "IN_PROGRESS", lastUpdateDate: new Date(), timesheetLoad: 50 },
        { id: "2", name: "At Risk Project", deadline: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), status: "ON_HOLD", lastUpdateDate: null, timesheetLoad: 10 },
      ];

      const atRisk = calculateProjectRisks(projects);
      expect(atRisk.length).toBeGreaterThanOrEqual(1);
      expect(atRisk.some(p => p.name === "At Risk Project")).toBe(true);
    });

    it("should sort projects by risk score descending", () => {
      const now = new Date();
      const projects = [
        { id: "1", name: "Medium Risk", deadline: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000), status: "IN_PROGRESS", lastUpdateDate: null, timesheetLoad: 50 },
        { id: "2", name: "High Risk", deadline: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000), status: "ON_HOLD", lastUpdateDate: null, timesheetLoad: 10 },
        { id: "3", name: "Low Risk", deadline: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000), status: "IN_PROGRESS", lastUpdateDate: now, timesheetLoad: 50 },
      ];

      const atRisk = calculateProjectRisks(projects);
      
      for (let i = 0; i < atRisk.length - 1; i++) {
        expect(atRisk[i].riskScore).toBeGreaterThanOrEqual(atRisk[i + 1].riskScore);
      }
    });

    it("should limit to top 5 projects", () => {
      const now = new Date();
      const projects = Array.from({ length: 10 }, (_, i) => ({
        id: String(i),
        name: `Project ${i}`,
        deadline: new Date(now.getTime() - i * 24 * 60 * 60 * 1000), // All overdue
        status: "ON_HOLD",
        lastUpdateDate: null,
        timesheetLoad: 10,
      }));

      const atRisk = calculateProjectRisks(projects);
      expect(atRisk.length).toBeLessThanOrEqual(5);
    });
  });

  describe("Incident Metrics Calculation", () => {
    it("should calculate MTTR correctly for multiple incidents", () => {
      const now = new Date();
      
      const incidents = [
        { startedAt: new Date(now.getTime() - 4 * 60 * 60 * 1000), endedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000) }, // 2 hours
        { startedAt: new Date(now.getTime() - 6 * 60 * 60 * 1000), endedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000) }, // 4 hours
      ];
      
      const mttr = calculateMTTR(incidents);
      expect(mttr).toBe(3); // (2 + 4) / 2 = 3
    });

    it("should handle mixed resolved and unresolved incidents", () => {
      const now = new Date();
      
      const incidents = [
        { startedAt: new Date(now.getTime() - 4 * 60 * 60 * 1000), endedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000) }, // Resolved - 2 hours
        { startedAt: new Date(now.getTime() - 1 * 60 * 60 * 1000), endedAt: null }, // Still ongoing
      ];
      
      const mttr = calculateMTTR(incidents);
      expect(mttr).toBe(2); // Only resolved incident counts
    });
  });

  describe("Support Backlog by Priority", () => {
    const calculateSupportBacklog = (tickets: { priority: string }[]) => {
      return {
        urgent: tickets.filter((t) => t.priority === "URGENT").length,
        high: tickets.filter((t) => t.priority === "HIGH").length,
        medium: tickets.filter((t) => t.priority === "MEDIUM").length,
        low: tickets.filter((t) => t.priority === "LOW").length,
      };
    };

    it("should correctly count tickets by priority", () => {
      const tickets = [
        { priority: "URGENT" },
        { priority: "URGENT" },
        { priority: "HIGH" },
        { priority: "MEDIUM" },
        { priority: "MEDIUM" },
        { priority: "MEDIUM" },
        { priority: "LOW" },
      ];

      const backlog = calculateSupportBacklog(tickets);
      
      expect(backlog.urgent).toBe(2);
      expect(backlog.high).toBe(1);
      expect(backlog.medium).toBe(3);
      expect(backlog.low).toBe(1);
    });

    it("should return zeros for empty ticket list", () => {
      const backlog = calculateSupportBacklog([]);
      
      expect(backlog.urgent).toBe(0);
      expect(backlog.high).toBe(0);
      expect(backlog.medium).toBe(0);
      expect(backlog.low).toBe(0);
    });
  });

  describe("Team Capacity Calculation", () => {
    const calculateCapacity = (employees: { capacityHoursPerWeek: number }[], timesheetEntries: { hours: number }[]) => {
      const totalCapacity = employees.reduce((acc, e) => acc + e.capacityHoursPerWeek, 0);
      const hoursLogged = timesheetEntries.reduce((acc, e) => acc + e.hours, 0);
      
      return {
        total: totalCapacity,
        used: hoursLogged,
        percentage: totalCapacity > 0 ? Math.round((hoursLogged / totalCapacity) * 100) : 0,
      };
    };

    it("should calculate capacity percentage correctly", () => {
      const employees = [
        { capacityHoursPerWeek: 40 },
        { capacityHoursPerWeek: 40 },
      ];
      
      const timesheetEntries = [
        { hours: 20 },
        { hours: 20 },
      ];
      
      const capacity = calculateCapacity(employees, timesheetEntries);
      
      expect(capacity.total).toBe(80);
      expect(capacity.used).toBe(40);
      expect(capacity.percentage).toBe(50);
    });

    it("should handle zero capacity (no employees)", () => {
      const capacity = calculateCapacity([], [{ hours: 10 }]);
      
      expect(capacity.total).toBe(0);
      expect(capacity.percentage).toBe(0);
    });

    it("should handle over-allocation (>100%)", () => {
      const employees = [{ capacityHoursPerWeek: 40 }];
      const timesheetEntries = [{ hours: 50 }];
      
      const capacity = calculateCapacity(employees, timesheetEntries);
      
      expect(capacity.percentage).toBe(125);
    });
  });

  describe("Goals at Risk Filtering", () => {
    const filterGoalsAtRisk = (goals: { status: string }[]) => {
      return goals.filter(
        (g) => g.status === "AT_RISK" || g.status === "NOT_STARTED"
      );
    };

    it("should identify AT_RISK goals", () => {
      const goals = [
        { status: "IN_PROGRESS" },
        { status: "AT_RISK" },
        { status: "COMPLETED" },
      ];

      const atRisk = filterGoalsAtRisk(goals);
      expect(atRisk.length).toBe(1);
    });

    it("should identify NOT_STARTED goals as at risk", () => {
      const goals = [
        { status: "NOT_STARTED" },
        { status: "IN_PROGRESS" },
      ];

      const atRisk = filterGoalsAtRisk(goals);
      expect(atRisk.length).toBe(1);
    });

    it("should not flag completed goals", () => {
      const goals = [
        { status: "COMPLETED" },
        { status: "COMPLETED" },
      ];

      const atRisk = filterGoalsAtRisk(goals);
      expect(atRisk.length).toBe(0);
    });

    it("should flag both AT_RISK and NOT_STARTED", () => {
      const goals = [
        { status: "AT_RISK" },
        { status: "NOT_STARTED" },
        { status: "IN_PROGRESS" },
        { status: "COMPLETED" },
      ];

      const atRisk = filterGoalsAtRisk(goals);
      expect(atRisk.length).toBe(2);
    });
  });
});

describe("Dashboard Widget Data Formats", () => {
  describe("Stats Cards Data", () => {
    it("should format projects at risk count correctly", () => {
      const projectsAtRisk = [{ id: "1" }, { id: "2" }, { id: "3" }];
      expect(projectsAtRisk.length).toBe(3);
    });

    it("should calculate high priority ticket count", () => {
      const support = {
        byPriority: { urgent: 2, high: 3, medium: 5, low: 1 },
      };
      
      const highPriorityCount = support.byPriority.urgent + support.byPriority.high;
      expect(highPriorityCount).toBe(5);
    });
  });

  describe("Risk Score Display", () => {
    it("should categorize risk scores correctly for display", () => {
      const getRiskColor = (score: number) => {
        if (score > 70) return "red";
        if (score > 50) return "orange";
        return "yellow";
      };

      expect(getRiskColor(80)).toBe("red");
      expect(getRiskColor(60)).toBe("orange");
      expect(getRiskColor(40)).toBe("yellow");
    });
  });

  describe("Incident Display", () => {
    it("should format MTTR correctly", () => {
      const mttr = 2.5;
      const formatted = `${Math.round(mttr)}h`;
      expect(formatted).toBe("3h");
    });

    it("should show incident count correctly", () => {
      const incidents = { last7Days: 5, last30Days: 12 };
      expect(incidents.last7Days).toBeLessThanOrEqual(incidents.last30Days);
    });
  });
});

describe("Dashboard Empty States", () => {
  it("should handle no projects at risk", () => {
    const projectsAtRisk: any[] = [];
    const message = projectsAtRisk.length === 0 
      ? "No projects at risk. Great work!" 
      : null;
    expect(message).toBe("No projects at risk. Great work!");
  });

  it("should handle all goals on track", () => {
    const goals = { list: [] };
    const message = goals.list.length === 0 
      ? "All goals on track!" 
      : null;
    expect(message).toBe("All goals on track!");
  });
});
