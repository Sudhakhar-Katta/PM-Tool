/**
 * Project Risk Scoring Engine
 * 
 * Computes a deterministic risk score (0-100) for projects based on
 * multiple weighted signals. The score is explainable and auditable.
 * 
 * AI is used ONLY afterward to explain the score - never to compute it.
 */

export type ProjectRiskResult = {
  score: number; // 0-100
  confidence: "Low" | "Medium" | "High";
  reasons: string[];
  signals: {
    deadlineRisk: number; // 0-1
    stalenessRisk: number; // 0-1
    statusRisk: number; // 0-1
    capacityRisk: number; // 0-1
    priorityRisk: number; // 0-1
  };
};

export type ProjectRiskInput = {
  daysUntilDeadline: number | null;
  daysSinceLastUpdate: number | null;
  status: "ON_TRACK" | "IN_PROGRESS" | "AT_RISK" | "BLOCKED";
  teamUtilizationPercent: number | null; // 100 = fully allocated
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
};

// Signal weights - must sum to 1.0
const WEIGHTS = {
  deadline: 0.30,
  staleness: 0.20,
  status: 0.20,
  capacity: 0.20,
  priority: 0.10,
} as const;

// Status risk mappings
const STATUS_RISK: Record<ProjectRiskInput["status"], number> = {
  ON_TRACK: 0.2,
  IN_PROGRESS: 0.4,
  AT_RISK: 0.7,
  BLOCKED: 0.95,
};

// Priority risk mappings
const PRIORITY_RISK: Record<ProjectRiskInput["priority"], number> = {
  LOW: 0.2,
  MEDIUM: 0.4,
  HIGH: 0.6,
  CRITICAL: 0.8,
};

// Human-readable reason templates
const REASON_TEMPLATES = {
  deadlineRisk: {
    high: "Deadline is very close or overdue",
    medium: "Deadline approaching within 2 weeks",
    low: "Deadline is comfortable",
    unknown: "No deadline set - adds uncertainty",
  },
  stalenessRisk: {
    high: "No project updates in over 2 weeks",
    medium: "Project updates are becoming stale",
    low: "Project has recent updates",
    unknown: "Update history unknown",
  },
  statusRisk: {
    high: "Project is blocked or at risk",
    medium: "Project status indicates potential issues",
    low: "Project is on track",
  },
  capacityRisk: {
    high: "Team is significantly over capacity",
    medium: "Team utilization is stretched",
    low: "Team has available capacity",
    unknown: "Team capacity data unavailable",
  },
  priorityRisk: {
    high: "High/Critical priority increases exposure",
    medium: "Medium priority project",
    low: "Lower priority reduces urgency",
  },
};

/**
 * Calculate deadline risk (0-1)
 */
function calculateDeadlineRisk(daysUntilDeadline: number | null): number {
  if (daysUntilDeadline === null) return 0.5;
  if (daysUntilDeadline < 0) return 1.0; // Overdue
  if (daysUntilDeadline <= 6) return 0.9;
  if (daysUntilDeadline <= 13) return 0.6;
  if (daysUntilDeadline <= 30) return 0.3;
  return 0.1; // >30 days
}

/**
 * Calculate staleness risk (0-1)
 */
function calculateStalenessRisk(daysSinceLastUpdate: number | null): number {
  if (daysSinceLastUpdate === null) return 0.6;
  if (daysSinceLastUpdate <= 3) return 0.1;
  if (daysSinceLastUpdate <= 7) return 0.3;
  if (daysSinceLastUpdate <= 14) return 0.6;
  return 0.9; // 15+ days
}

/**
 * Calculate capacity risk (0-1)
 */
function calculateCapacityRisk(teamUtilizationPercent: number | null): number {
  if (teamUtilizationPercent === null) return 0.5;
  if (teamUtilizationPercent <= 80) return 0.2;
  if (teamUtilizationPercent <= 100) return 0.5;
  if (teamUtilizationPercent <= 120) return 0.8;
  return 1.0; // >120%
}

/**
 * Determine confidence level based on null inputs
 */
function calculateConfidence(input: ProjectRiskInput): "Low" | "Medium" | "High" {
  let nullCount = 0;
  if (input.daysUntilDeadline === null) nullCount++;
  if (input.daysSinceLastUpdate === null) nullCount++;
  if (input.teamUtilizationPercent === null) nullCount++;

  if (nullCount >= 2) return "Low";
  if (nullCount === 1) return "Medium";
  return "High";
}

/**
 * Generate human-readable reasons for the top risk signals
 */
function generateReasons(signals: ProjectRiskResult["signals"], input: ProjectRiskInput): string[] {
  const signalEntries: Array<{ key: keyof typeof signals; value: number; reason: string }> = [
    {
      key: "deadlineRisk",
      value: signals.deadlineRisk,
      reason:
        input.daysUntilDeadline === null
          ? REASON_TEMPLATES.deadlineRisk.unknown
          : signals.deadlineRisk >= 0.7
          ? REASON_TEMPLATES.deadlineRisk.high
          : signals.deadlineRisk >= 0.4
          ? REASON_TEMPLATES.deadlineRisk.medium
          : REASON_TEMPLATES.deadlineRisk.low,
    },
    {
      key: "stalenessRisk",
      value: signals.stalenessRisk,
      reason:
        input.daysSinceLastUpdate === null
          ? REASON_TEMPLATES.stalenessRisk.unknown
          : signals.stalenessRisk >= 0.7
          ? REASON_TEMPLATES.stalenessRisk.high
          : signals.stalenessRisk >= 0.4
          ? REASON_TEMPLATES.stalenessRisk.medium
          : REASON_TEMPLATES.stalenessRisk.low,
    },
    {
      key: "statusRisk",
      value: signals.statusRisk,
      reason:
        signals.statusRisk >= 0.7
          ? REASON_TEMPLATES.statusRisk.high
          : signals.statusRisk >= 0.4
          ? REASON_TEMPLATES.statusRisk.medium
          : REASON_TEMPLATES.statusRisk.low,
    },
    {
      key: "capacityRisk",
      value: signals.capacityRisk,
      reason:
        input.teamUtilizationPercent === null
          ? REASON_TEMPLATES.capacityRisk.unknown
          : signals.capacityRisk >= 0.7
          ? REASON_TEMPLATES.capacityRisk.high
          : signals.capacityRisk >= 0.4
          ? REASON_TEMPLATES.capacityRisk.medium
          : REASON_TEMPLATES.capacityRisk.low,
    },
    {
      key: "priorityRisk",
      value: signals.priorityRisk,
      reason:
        signals.priorityRisk >= 0.6
          ? REASON_TEMPLATES.priorityRisk.high
          : signals.priorityRisk >= 0.4
          ? REASON_TEMPLATES.priorityRisk.medium
          : REASON_TEMPLATES.priorityRisk.low,
    },
  ];

  // Sort by risk value descending and take top 3
  return signalEntries
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
    .map((entry) => entry.reason);
}

/**
 * Main scoring function - computes project risk deterministically
 */
export function calculateProjectRisk(input: ProjectRiskInput): ProjectRiskResult {
  // Calculate individual signals
  const signals = {
    deadlineRisk: calculateDeadlineRisk(input.daysUntilDeadline),
    stalenessRisk: calculateStalenessRisk(input.daysSinceLastUpdate),
    statusRisk: STATUS_RISK[input.status],
    capacityRisk: calculateCapacityRisk(input.teamUtilizationPercent),
    priorityRisk: PRIORITY_RISK[input.priority],
  };

  // Calculate weighted score
  const weightedSum =
    signals.deadlineRisk * WEIGHTS.deadline +
    signals.stalenessRisk * WEIGHTS.staleness +
    signals.statusRisk * WEIGHTS.status +
    signals.capacityRisk * WEIGHTS.capacity +
    signals.priorityRisk * WEIGHTS.priority;

  const score = Math.round(100 * weightedSum);

  // Determine confidence
  const confidence = calculateConfidence(input);

  // Generate reasons
  const reasons = generateReasons(signals, input);

  return {
    score: Math.min(100, Math.max(0, score)), // Clamp to 0-100
    confidence,
    reasons,
    signals,
  };
}

/**
 * Helper to get risk level from score
 */
export function getRiskLevel(score: number): "low" | "medium" | "high" {
  if (score < 40) return "low";
  if (score < 70) return "medium";
  return "high";
}

/**
 * Helper to get risk color from score
 */
export function getRiskColor(score: number): "green" | "yellow" | "red" {
  if (score < 40) return "green";
  if (score < 70) return "yellow";
  return "red";
}
