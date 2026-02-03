import { describe, it, expect } from "vitest";
import { createTeamSchema } from "@/lib/validations/team";
import { createProjectSchema } from "@/lib/validations/project";
import { createIncidentSchema } from "@/lib/validations/incident";
import { createSupportTicketSchema } from "@/lib/validations/support";

describe("Team Validation", () => {
  it("validates valid team input", () => {
    const input = {
      name: "Engineering",
      purpose: "Build stuff",
    };
    const result = createTeamSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("rejects empty name", () => {
    const input = { name: "" };
    const result = createTeamSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("allows optional purpose", () => {
    const input = { name: "Team" };
    const result = createTeamSchema.safeParse(input);
    expect(result.success).toBe(true);
  });
});

describe("Project Validation", () => {
  it("validates valid project input", () => {
    const input = {
      name: "New Project",
      teamId: "team-123",
      status: "PLANNING",
      priority: "HIGH",
    };
    const result = createProjectSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("requires name field", () => {
    const input = {
      teamId: "team-123",
      status: "PLANNING",
    };
    const result = createProjectSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("requires teamId field", () => {
    const input = {
      name: "Project",
      status: "PLANNING",
    };
    const result = createProjectSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("allows optional deadline", () => {
    const input = {
      name: "Project",
      teamId: "team-123",
    };
    const result = createProjectSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("accepts any status string (SQLite compatible)", () => {
    // Since we use SQLite, status is a plain string - validation is at app level
    const input = {
      name: "Project",
      teamId: "team-123",
      status: "CUSTOM_STATUS",
    };
    const result = createProjectSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("accepts any priority string (SQLite compatible)", () => {
    // Since we use SQLite, priority is a plain string - validation is at app level
    const input = {
      name: "Project",
      teamId: "team-123",
      priority: "CUSTOM_PRIORITY",
    };
    const result = createProjectSchema.safeParse(input);
    expect(result.success).toBe(true);
  });
});

describe("Incident Validation", () => {
  it("validates valid incident input", () => {
    const input = {
      title: "API Outage",
      system: "API",
      severity: "SEV1",
      status: "INVESTIGATING",
      startedAt: new Date(),
    };
    const result = createIncidentSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("requires title field", () => {
    const input = {
      system: "System",
      severity: "SEV1",
      status: "INVESTIGATING",
      startedAt: new Date(),
    };
    const result = createIncidentSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("accepts valid severity values", () => {
    for (const severity of ["SEV1", "SEV2", "SEV3", "SEV4"]) {
      const input = {
        title: "Incident",
        system: "System",
        severity,
        status: "INVESTIGATING",
        startedAt: new Date(),
      };
      const result = createIncidentSchema.safeParse(input);
      expect(result.success).toBe(true);
    }
  });

  it("accepts any severity string (SQLite compatible)", () => {
    const input = {
      title: "Incident",
      system: "System",
      severity: "CUSTOM_SEV",
      status: "INVESTIGATING",
      startedAt: new Date(),
    };
    const result = createIncidentSchema.safeParse(input);
    expect(result.success).toBe(true);
  });
});

describe("Support Ticket Validation", () => {
  it("validates valid ticket input", () => {
    const input = {
      title: "Bug Report",
      category: "BUG",
      priority: "HIGH",
      status: "OPEN",
    };
    const result = createSupportTicketSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("requires title field", () => {
    const input = {
      category: "BUG",
      priority: "HIGH",
    };
    const result = createSupportTicketSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("allows all valid categories", () => {
    for (const category of ["BUG", "FEATURE_REQUEST", "QUESTION", "MAINTENANCE", "OTHER"]) {
      const input = { title: "Ticket", category, priority: "MEDIUM", status: "OPEN" };
      const result = createSupportTicketSchema.safeParse(input);
      expect(result.success).toBe(true);
    }
  });

  it("allows all valid priorities", () => {
    for (const priority of ["LOW", "MEDIUM", "HIGH", "URGENT"]) {
      const input = { title: "Ticket", category: "BUG", priority, status: "OPEN" };
      const result = createSupportTicketSchema.safeParse(input);
      expect(result.success).toBe(true);
    }
  });

  it("accepts any category string (SQLite compatible)", () => {
    const input = {
      title: "Ticket",
      category: "CUSTOM_CATEGORY",
      priority: "MEDIUM",
      status: "OPEN",
    };
    const result = createSupportTicketSchema.safeParse(input);
    expect(result.success).toBe(true);
  });
});
