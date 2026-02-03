import { describe, it, expect } from "vitest";
import { createProjectSchema, updateProjectSchema } from "@/lib/validations/project";
import { createTeamSchema, updateTeamSchema } from "@/lib/validations/team";
import { createEmployeeSchema, updateEmployeeSchema } from "@/lib/validations/employee";
import { createIncidentSchema, updateIncidentSchema } from "@/lib/validations/incident";
import { createSupportTicketSchema, updateSupportTicketSchema } from "@/lib/validations/support";
import { createGoalSchema, updateGoalSchema } from "@/lib/validations/goal";
import { createReportLinkSchema, updateReportLinkSchema } from "@/lib/validations/report";

describe("Project Validations", () => {
  describe("createProjectSchema", () => {
    it("should validate a valid project", () => {
      const validProject = {
        name: "Test Project",
        description: "A test project",
        teamId: "team-123",
        status: "PLANNING",
        priority: "HIGH",
      };

      const result = createProjectSchema.safeParse(validProject);
      expect(result.success).toBe(true);
    });

    it("should reject project without name", () => {
      const invalidProject = {
        teamId: "team-123",
        status: "PLANNING",
        priority: "HIGH",
      };

      const result = createProjectSchema.safeParse(invalidProject);
      expect(result.success).toBe(false);
    });

    it("should reject project without teamId", () => {
      const invalidProject = {
        name: "Test Project",
        status: "PLANNING",
        priority: "HIGH",
      };

      const result = createProjectSchema.safeParse(invalidProject);
      expect(result.success).toBe(false);
    });

    it("should accept valid deadline date", () => {
      const validProject = {
        name: "Test Project",
        teamId: "team-123",
        status: "PLANNING",
        priority: "HIGH",
        deadline: new Date(),
      };

      const result = createProjectSchema.safeParse(validProject);
      expect(result.success).toBe(true);
    });

    it("should coerce string date to Date object", () => {
      const validProject = {
        name: "Test Project",
        teamId: "team-123",
        status: "PLANNING",
        priority: "HIGH",
        deadline: "2024-06-15",
      };

      const result = createProjectSchema.safeParse(validProject);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.deadline).toBeInstanceOf(Date);
      }
    });

    it("should have default status", () => {
      const validProject = {
        name: "Test Project",
        teamId: "team-123",
        priority: "HIGH",
      };

      const result = createProjectSchema.safeParse(validProject);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe("PLANNING");
      }
    });
  });

  describe("updateProjectSchema", () => {
    it("should allow partial updates", () => {
      const partialUpdate = { name: "Updated Name" };
      const result = updateProjectSchema.safeParse(partialUpdate);
      expect(result.success).toBe(true);
    });

    it("should allow empty update", () => {
      const result = updateProjectSchema.safeParse({});
      expect(result.success).toBe(true);
    });
  });
});

describe("Team Validations", () => {
  describe("createTeamSchema", () => {
    it("should validate a valid team", () => {
      const validTeam = {
        name: "Engineering Team",
        purpose: "Build software",
      };

      const result = createTeamSchema.safeParse(validTeam);
      expect(result.success).toBe(true);
    });

    it("should reject team without name", () => {
      const invalidTeam = {
        purpose: "Build software",
      };

      const result = createTeamSchema.safeParse(invalidTeam);
      expect(result.success).toBe(false);
    });

    it("should accept optional fields", () => {
      const validTeam = {
        name: "Engineering Team",
        purpose: "Build software",
        ownerEmail: "owner@example.com",
        ownerPhone: "123-456-7890",
        trelloLink: "https://trello.com/board",
        tfsLink: "https://tfs.example.com/project",
      };

      const result = createTeamSchema.safeParse(validTeam);
      expect(result.success).toBe(true);
    });
  });
});

describe("Employee Validations", () => {
  describe("createEmployeeSchema", () => {
    it("should validate a valid employee", () => {
      const validEmployee = {
        name: "John Doe",
        email: "john@example.com",
        title: "Software Engineer",
        teamId: "team-123",
        startDate: new Date(),
      };

      const result = createEmployeeSchema.safeParse(validEmployee);
      expect(result.success).toBe(true);
    });

    it("should reject invalid email", () => {
      const invalidEmployee = {
        name: "John Doe",
        email: "invalid-email",
        title: "Software Engineer",
        teamId: "team-123",
        startDate: new Date(),
      };

      const result = createEmployeeSchema.safeParse(invalidEmployee);
      expect(result.success).toBe(false);
    });

    it("should reject employee without name", () => {
      const invalidEmployee = {
        email: "john@example.com",
        title: "Software Engineer",
        teamId: "team-123",
        startDate: new Date(),
      };

      const result = createEmployeeSchema.safeParse(invalidEmployee);
      expect(result.success).toBe(false);
    });

    it("should have default status ACTIVE", () => {
      const validEmployee = {
        name: "John Doe",
        email: "john@example.com",
        title: "Software Engineer",
        teamId: "team-123",
        startDate: new Date(),
      };

      const result = createEmployeeSchema.safeParse(validEmployee);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe("ACTIVE");
      }
    });

    it("should accept optional fields", () => {
      const validEmployee = {
        name: "John Doe",
        email: "john@example.com",
        title: "Software Engineer",
        teamId: "team-123",
        startDate: new Date(),
        city: "New York",
        state: "NY",
        phone: "555-1234",
        softwareSkills: "JavaScript, Python, SQL",
      };

      const result = createEmployeeSchema.safeParse(validEmployee);
      expect(result.success).toBe(true);
    });

    it("should validate capacity hours within range", () => {
      const validEmployee = {
        name: "John Doe",
        email: "john@example.com",
        title: "Software Engineer",
        teamId: "team-123",
        startDate: new Date(),
        capacityHoursPerWeek: 40,
      };

      const result = createEmployeeSchema.safeParse(validEmployee);
      expect(result.success).toBe(true);
    });

    it("should reject capacity hours above 168", () => {
      const invalidEmployee = {
        name: "John Doe",
        email: "john@example.com",
        title: "Software Engineer",
        teamId: "team-123",
        startDate: new Date(),
        capacityHoursPerWeek: 200,
      };

      const result = createEmployeeSchema.safeParse(invalidEmployee);
      expect(result.success).toBe(false);
    });
  });
});

describe("Incident Validations", () => {
  describe("createIncidentSchema", () => {
    it("should validate a valid incident", () => {
      const validIncident = {
        title: "Database Outage",
        system: "PostgreSQL",
        severity: "SEV1",
        status: "INVESTIGATING",
        startedAt: new Date(),
      };

      const result = createIncidentSchema.safeParse(validIncident);
      expect(result.success).toBe(true);
    });

    it("should reject incident without title", () => {
      const invalidIncident = {
        system: "PostgreSQL",
        severity: "SEV1",
        status: "INVESTIGATING",
        startedAt: new Date(),
      };

      const result = createIncidentSchema.safeParse(invalidIncident);
      expect(result.success).toBe(false);
    });

    it("should accept optional endedAt", () => {
      const validIncident = {
        title: "Database Outage",
        system: "PostgreSQL",
        severity: "SEV1",
        status: "RESOLVED",
        startedAt: new Date(Date.now() - 60 * 60 * 1000),
        endedAt: new Date(),
      };

      const result = createIncidentSchema.safeParse(validIncident);
      expect(result.success).toBe(true);
    });

    it("should accept optional btis fields", () => {
      const validIncident = {
        title: "Database Outage",
        system: "PostgreSQL",
        severity: "SEV1",
        status: "INVESTIGATING",
        startedAt: new Date(),
        ticketNumber: "INC-001",
        downtimeHours: 2.5,
        impactDollars: 50000,
        lobsImpacted: "Finance, HR, Sales",
      };

      const result = createIncidentSchema.safeParse(validIncident);
      expect(result.success).toBe(true);
    });
  });
});

describe("Support Ticket Validations", () => {
  describe("createSupportTicketSchema", () => {
    it("should validate a valid support ticket", () => {
      const validTicket = {
        title: "Cannot login",
        description: "User cannot access the system",
        category: "ACCESS",
        priority: "HIGH",
        status: "OPEN",
      };

      const result = createSupportTicketSchema.safeParse(validTicket);
      expect(result.success).toBe(true);
    });

    it("should reject ticket without title", () => {
      const invalidTicket = {
        description: "User cannot access the system",
        category: "ACCESS",
        priority: "HIGH",
        status: "OPEN",
      };

      const result = createSupportTicketSchema.safeParse(invalidTicket);
      expect(result.success).toBe(false);
    });

    it("should have default status OPEN", () => {
      const validTicket = {
        title: "Cannot login",
        category: "ACCESS",
        priority: "HIGH",
      };

      const result = createSupportTicketSchema.safeParse(validTicket);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe("OPEN");
      }
    });

    it("should accept btis fields", () => {
      const validTicket = {
        title: "Cannot login",
        category: "ACCESS",
        priority: "HIGH",
        status: "OPEN",
        ticketNumber: "TKT-001",
        severity: "P1",
        application: "Main Portal",
        reportedBy: "John Doe",
      };

      const result = createSupportTicketSchema.safeParse(validTicket);
      expect(result.success).toBe(true);
    });
  });
});

describe("Goal Validations", () => {
  describe("createGoalSchema", () => {
    it("should validate a valid goal", () => {
      const validGoal = {
        title: "Reduce MTTR by 20%",
        ownerTeamId: "team-123",
        month: new Date(),
        status: "IN_PROGRESS",
      };

      const result = createGoalSchema.safeParse(validGoal);
      expect(result.success).toBe(true);
    });

    it("should reject goal without title", () => {
      const invalidGoal = {
        ownerTeamId: "team-123",
        month: new Date(),
      };

      const result = createGoalSchema.safeParse(invalidGoal);
      expect(result.success).toBe(false);
    });

    it("should accept optional btis fields", () => {
      const validGoal = {
        title: "Reduce MTTR by 20%",
        ownerTeamId: "team-123",
        month: new Date(),
        status: "IN_PROGRESS",
        area: "Operations",
        priority: 1,
        baName: "Business Analyst",
        beforePercent: 0,
        afterPercent: 50,
        qaGoals: "Ensure 95% test coverage",
      };

      const result = createGoalSchema.safeParse(validGoal);
      expect(result.success).toBe(true);
    });
  });
});

describe("Report Link Validations", () => {
  describe("createReportLinkSchema", () => {
    it("should validate a valid report link", () => {
      const validReport = {
        title: "Monthly Sales Report",
        url: "https://powerbi.com/report/123",
      };

      const result = createReportLinkSchema.safeParse(validReport);
      expect(result.success).toBe(true);
    });

    it("should reject report without title", () => {
      const invalidReport = {
        url: "https://powerbi.com/report/123",
      };

      const result = createReportLinkSchema.safeParse(invalidReport);
      expect(result.success).toBe(false);
    });

    it("should reject report without URL", () => {
      const invalidReport = {
        title: "Monthly Sales Report",
      };

      const result = createReportLinkSchema.safeParse(invalidReport);
      expect(result.success).toBe(false);
    });

    it("should reject invalid URL", () => {
      const invalidReport = {
        title: "Monthly Sales Report",
        url: "not-a-valid-url",
      };

      const result = createReportLinkSchema.safeParse(invalidReport);
      expect(result.success).toBe(false);
    });

    it("should accept btis fields", () => {
      const validReport = {
        title: "Monthly Sales Report",
        url: "https://powerbi.com/report/123",
        stream: "Finance",
        workspace: "Corporate",
        pages: 5,
        sources: "SAP, Oracle, SQL Server",
        schemaName: "dbo",
        schedule: "Daily at 6 AM",
        frequency: "DAILY",
        lob: "Sales",
        stakeholder: "CFO",
        isActive: true,
      };

      const result = createReportLinkSchema.safeParse(validReport);
      expect(result.success).toBe(true);
    });
  });
});
