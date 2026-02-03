import { describe, it, expect } from "vitest";

/**
 * Component Logic Tests
 * 
 * These tests validate the business logic used by UI components
 * without requiring a DOM or React testing setup.
 */

describe("StatusBadge Logic", () => {
  type StatusType =
    | "PLANNING"
    | "IN_PROGRESS"
    | "ON_HOLD"
    | "COMPLETED"
    | "CANCELLED"
    | "OPEN"
    | "WAITING_ON_CUSTOMER"
    | "RESOLVED"
    | "CLOSED"
    | "INVESTIGATING"
    | "IDENTIFIED"
    | "MONITORING"
    | "NOT_STARTED"
    | "AT_RISK"
    | "MISSED"
    | "ACTIVE"
    | "ON_LEAVE"
    | "INACTIVE";

  const statusConfig: Record<StatusType, { label: string; variant: string }> = {
    PLANNING: { label: "Planning", variant: "bg-slate-100 text-slate-700" },
    IN_PROGRESS: { label: "In Progress", variant: "bg-blue-100 text-blue-700" },
    ON_HOLD: { label: "On Hold", variant: "bg-yellow-100 text-yellow-700" },
    COMPLETED: { label: "Completed", variant: "bg-green-100 text-green-700" },
    CANCELLED: { label: "Cancelled", variant: "bg-gray-100 text-gray-700" },
    OPEN: { label: "Open", variant: "bg-blue-100 text-blue-700" },
    WAITING_ON_CUSTOMER: { label: "Waiting", variant: "bg-yellow-100 text-yellow-700" },
    RESOLVED: { label: "Resolved", variant: "bg-green-100 text-green-700" },
    CLOSED: { label: "Closed", variant: "bg-gray-100 text-gray-700" },
    INVESTIGATING: { label: "Investigating", variant: "bg-red-100 text-red-700" },
    IDENTIFIED: { label: "Identified", variant: "bg-orange-100 text-orange-700" },
    MONITORING: { label: "Monitoring", variant: "bg-blue-100 text-blue-700" },
    NOT_STARTED: { label: "Not Started", variant: "bg-slate-100 text-slate-700" },
    AT_RISK: { label: "At Risk", variant: "bg-red-100 text-red-700" },
    MISSED: { label: "Missed", variant: "bg-gray-100 text-gray-700" },
    ACTIVE: { label: "Active", variant: "bg-green-100 text-green-700" },
    ON_LEAVE: { label: "On Leave", variant: "bg-yellow-100 text-yellow-700" },
    INACTIVE: { label: "Inactive", variant: "bg-gray-100 text-gray-700" },
  };

  const getStatusConfig = (status: string) => {
    return statusConfig[status as StatusType] || { label: status, variant: "bg-gray-100 text-gray-700" };
  };

  describe("Project Statuses", () => {
    it("should return correct label for PLANNING", () => {
      expect(getStatusConfig("PLANNING").label).toBe("Planning");
    });

    it("should return correct label for IN_PROGRESS", () => {
      expect(getStatusConfig("IN_PROGRESS").label).toBe("In Progress");
    });

    it("should return correct label for ON_HOLD", () => {
      expect(getStatusConfig("ON_HOLD").label).toBe("On Hold");
    });

    it("should return correct label for COMPLETED", () => {
      expect(getStatusConfig("COMPLETED").label).toBe("Completed");
    });

    it("should return warning variant for ON_HOLD", () => {
      expect(getStatusConfig("ON_HOLD").variant).toContain("yellow");
    });

    it("should return success variant for COMPLETED", () => {
      expect(getStatusConfig("COMPLETED").variant).toContain("green");
    });
  });

  describe("Incident Statuses", () => {
    it("should return danger variant for INVESTIGATING", () => {
      expect(getStatusConfig("INVESTIGATING").variant).toContain("red");
    });

    it("should return warning variant for IDENTIFIED", () => {
      expect(getStatusConfig("IDENTIFIED").variant).toContain("orange");
    });
  });

  describe("Goal Statuses", () => {
    it("should return danger variant for AT_RISK", () => {
      expect(getStatusConfig("AT_RISK").variant).toContain("red");
    });

    it("should return neutral variant for NOT_STARTED", () => {
      expect(getStatusConfig("NOT_STARTED").variant).toContain("slate");
    });
  });

  describe("Unknown Status Handling", () => {
    it("should handle unknown status gracefully", () => {
      const config = getStatusConfig("UNKNOWN_STATUS");
      expect(config.label).toBe("UNKNOWN_STATUS");
      expect(config.variant).toContain("gray");
    });
  });
});

describe("PriorityPill Logic", () => {
  type PriorityType = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | "URGENT" | "SEV1" | "SEV2" | "SEV3" | "SEV4";

  const priorityConfig: Record<PriorityType, { label: string; variant: string }> = {
    LOW: { label: "Low", variant: "bg-slate-100 text-slate-600" },
    MEDIUM: { label: "Medium", variant: "bg-blue-100 text-blue-600" },
    HIGH: { label: "High", variant: "bg-orange-100 text-orange-600" },
    CRITICAL: { label: "Critical", variant: "bg-red-100 text-red-600" },
    URGENT: { label: "Urgent", variant: "bg-red-100 text-red-600" },
    SEV1: { label: "SEV1", variant: "bg-red-100 text-red-600" },
    SEV2: { label: "SEV2", variant: "bg-orange-100 text-orange-600" },
    SEV3: { label: "SEV3", variant: "bg-yellow-100 text-yellow-600" },
    SEV4: { label: "SEV4", variant: "bg-slate-100 text-slate-600" },
  };

  const getPriorityConfig = (priority: string) => {
    return priorityConfig[priority as PriorityType] || priorityConfig.MEDIUM;
  };

  it("should return correct label for each priority", () => {
    expect(getPriorityConfig("LOW").label).toBe("Low");
    expect(getPriorityConfig("MEDIUM").label).toBe("Medium");
    expect(getPriorityConfig("HIGH").label).toBe("High");
    expect(getPriorityConfig("CRITICAL").label).toBe("Critical");
    expect(getPriorityConfig("URGENT").label).toBe("Urgent");
  });

  it("should return red variant for critical priorities", () => {
    expect(getPriorityConfig("CRITICAL").variant).toContain("red");
    expect(getPriorityConfig("URGENT").variant).toContain("red");
    expect(getPriorityConfig("SEV1").variant).toContain("red");
  });

  it("should return orange variant for high priorities", () => {
    expect(getPriorityConfig("HIGH").variant).toContain("orange");
    expect(getPriorityConfig("SEV2").variant).toContain("orange");
  });

  it("should return neutral variant for low priorities", () => {
    expect(getPriorityConfig("LOW").variant).toContain("slate");
    expect(getPriorityConfig("SEV4").variant).toContain("slate");
  });

  it("should fallback to MEDIUM for unknown priority", () => {
    const config = getPriorityConfig("UNKNOWN");
    expect(config.label).toBe("Medium");
  });
});

describe("Data Table Filtering", () => {
  interface TableRow {
    id: string;
    name: string;
    status: string;
    priority: string;
  }

  const filterRows = (rows: TableRow[], filters: { status?: string; search?: string }) => {
    return rows.filter((row) => {
      if (filters.status && filters.status !== "ALL" && row.status !== filters.status) {
        return false;
      }
      if (filters.search && !row.name.toLowerCase().includes(filters.search.toLowerCase())) {
        return false;
      }
      return true;
    });
  };

  const sampleRows: TableRow[] = [
    { id: "1", name: "Project Alpha", status: "IN_PROGRESS", priority: "HIGH" },
    { id: "2", name: "Project Beta", status: "COMPLETED", priority: "MEDIUM" },
    { id: "3", name: "API Migration", status: "IN_PROGRESS", priority: "CRITICAL" },
    { id: "4", name: "Documentation", status: "PLANNING", priority: "LOW" },
  ];

  it("should filter by status", () => {
    const filtered = filterRows(sampleRows, { status: "IN_PROGRESS" });
    expect(filtered.length).toBe(2);
    expect(filtered.every(r => r.status === "IN_PROGRESS")).toBe(true);
  });

  it("should filter by search term", () => {
    const filtered = filterRows(sampleRows, { search: "project" });
    expect(filtered.length).toBe(2);
    expect(filtered.every(r => r.name.toLowerCase().includes("project"))).toBe(true);
  });

  it("should combine filters", () => {
    const filtered = filterRows(sampleRows, { status: "IN_PROGRESS", search: "project" });
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe("Project Alpha");
  });

  it("should return all rows when status is ALL", () => {
    const filtered = filterRows(sampleRows, { status: "ALL" });
    expect(filtered.length).toBe(4);
  });

  it("should be case-insensitive for search", () => {
    const filtered = filterRows(sampleRows, { search: "API" });
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe("API Migration");
  });
});

describe("Pagination Logic", () => {
  const paginate = <T>(items: T[], page: number, pageSize: number) => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return {
      items: items.slice(start, end),
      totalPages: Math.ceil(items.length / pageSize),
      currentPage: page,
      totalItems: items.length,
    };
  };

  const allItems = Array.from({ length: 25 }, (_, i) => ({ id: i + 1 }));

  it("should return correct page of items", () => {
    const result = paginate(allItems, 1, 10);
    expect(result.items.length).toBe(10);
    expect(result.items[0].id).toBe(1);
    expect(result.items[9].id).toBe(10);
  });

  it("should calculate total pages correctly", () => {
    const result = paginate(allItems, 1, 10);
    expect(result.totalPages).toBe(3);
  });

  it("should handle last page with fewer items", () => {
    const result = paginate(allItems, 3, 10);
    expect(result.items.length).toBe(5);
    expect(result.items[0].id).toBe(21);
  });

  it("should return empty array for out of range page", () => {
    const result = paginate(allItems, 10, 10);
    expect(result.items.length).toBe(0);
  });
});

describe("Sorting Logic", () => {
  interface SortableItem {
    name: string;
    date: Date;
    priority: number;
  }

  const sortItems = <K extends keyof SortableItem>(
    items: SortableItem[],
    key: K,
    direction: "asc" | "desc"
  ) => {
    return [...items].sort((a, b) => {
      const aVal = a[key];
      const bVal = b[key];
      
      let comparison = 0;
      if (aVal < bVal) comparison = -1;
      if (aVal > bVal) comparison = 1;
      
      return direction === "desc" ? -comparison : comparison;
    });
  };

  const items: SortableItem[] = [
    { name: "Charlie", date: new Date("2024-03-01"), priority: 2 },
    { name: "Alpha", date: new Date("2024-01-01"), priority: 3 },
    { name: "Beta", date: new Date("2024-02-01"), priority: 1 },
  ];

  it("should sort by name ascending", () => {
    const sorted = sortItems(items, "name", "asc");
    expect(sorted[0].name).toBe("Alpha");
    expect(sorted[1].name).toBe("Beta");
    expect(sorted[2].name).toBe("Charlie");
  });

  it("should sort by name descending", () => {
    const sorted = sortItems(items, "name", "desc");
    expect(sorted[0].name).toBe("Charlie");
    expect(sorted[2].name).toBe("Alpha");
  });

  it("should sort by date ascending", () => {
    const sorted = sortItems(items, "date", "asc");
    expect(sorted[0].name).toBe("Alpha"); // Jan
    expect(sorted[2].name).toBe("Charlie"); // Mar
  });

  it("should sort by priority descending", () => {
    const sorted = sortItems(items, "priority", "desc");
    expect(sorted[0].priority).toBe(3);
    expect(sorted[2].priority).toBe(1);
  });
});
