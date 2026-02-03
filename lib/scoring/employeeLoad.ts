/**
 * Employee Load Scoring Engine
 * 
 * Computes a deterministic load/burnout risk score (0-100) for employees
 * based on utilization, project count, and context switching signals.
 * 
 * AI is used ONLY afterward to explain the score - never to compute it.
 */

export type EmployeeLoadResult = {
  score: number; // 0-100
  confidence: "Low" | "Medium" | "High";
  reasons: string[];
  signals: {
    utilizationRisk: number; // 0-1
    projectCountRisk: number; // 0-1
    contextSwitchRisk: number; // 0-1
  };
};

export type EmployeeLoadInput = {
  hoursLoggedThisWeek: number | null;
  weeklyCapacityHours: number | null;
  activeProjectCount: number | null;
  highPriorityProjectCount: number | null;
};

// Signal weights - must sum to 1.0
const WEIGHTS = {
  utilization: 0.5,
  projectCount: 0.3,
  contextSwitch: 0.2,
} as const;

// Human-readable reason templates
const REASON_TEMPLATES = {
  utilizationRisk: {
    overloaded: "Working significantly over capacity",
    stretched: "Near or at full capacity",
    balanced: "Healthy workload level",
    underutilized: "Has available bandwidth",
    unknown: "Timesheet data unavailable",
  },
  projectCountRisk: {
    tooMany: "Spread across too many projects (7+)",
    high: "Managing many active projects (5-6)",
    moderate: "Handling multiple projects (3-4)",
    manageable: "Focused on few projects",
    unknown: "Project assignment data unavailable",
  },
  contextSwitchRisk: {
    severe: "Juggling 4+ high-priority projects",
    high: "Multiple competing priorities",
    moderate: "Some priority conflicts",
    low: "Clear priority focus",
    unknown: "Priority data unavailable",
  },
};

/**
 * Calculate utilization risk (0-1)
 */
function calculateUtilizationRisk(
  hoursLogged: number | null,
  capacity: number | null
): number {
  if (hoursLogged === null || capacity === null || capacity === 0) {
    return 0.5; // Unknown
  }

  const utilization = hoursLogged / capacity;

  if (utilization <= 0.8) return 0.2;
  if (utilization <= 1.0) return 0.5;
  if (utilization <= 1.2) return 0.8;
  return 1.0; // >120%
}

/**
 * Calculate project count risk (0-1)
 */
function calculateProjectCountRisk(activeProjectCount: number | null): number {
  if (activeProjectCount === null) return 0.5;
  if (activeProjectCount <= 2) return 0.2;
  if (activeProjectCount <= 4) return 0.5;
  if (activeProjectCount <= 6) return 0.8;
  return 1.0; // 7+
}

/**
 * Calculate context switch risk based on high-priority project count (0-1)
 */
function calculateContextSwitchRisk(highPriorityCount: number | null): number {
  if (highPriorityCount === null) return 0.5;
  if (highPriorityCount <= 1) return 0.2;
  if (highPriorityCount <= 3) return 0.6;
  return 0.9; // 4+
}

/**
 * Determine confidence level based on null inputs
 */
function calculateConfidence(input: EmployeeLoadInput): "Low" | "Medium" | "High" {
  let nullCount = 0;
  if (input.hoursLoggedThisWeek === null || input.weeklyCapacityHours === null) nullCount++;
  if (input.activeProjectCount === null) nullCount++;
  if (input.highPriorityProjectCount === null) nullCount++;

  if (nullCount >= 2) return "Low";
  if (nullCount === 1) return "Medium";
  return "High";
}

/**
 * Calculate utilization percentage for reasoning
 */
function getUtilizationPercent(
  hoursLogged: number | null,
  capacity: number | null
): number | null {
  if (hoursLogged === null || capacity === null || capacity === 0) return null;
  return Math.round((hoursLogged / capacity) * 100);
}

/**
 * Generate human-readable reasons for the top risk signals
 */
function generateReasons(
  signals: EmployeeLoadResult["signals"],
  input: EmployeeLoadInput
): string[] {
  const utilizationPercent = getUtilizationPercent(
    input.hoursLoggedThisWeek,
    input.weeklyCapacityHours
  );

  const signalEntries: Array<{ key: keyof typeof signals; value: number; reason: string }> = [
    {
      key: "utilizationRisk",
      value: signals.utilizationRisk,
      reason:
        utilizationPercent === null
          ? REASON_TEMPLATES.utilizationRisk.unknown
          : signals.utilizationRisk >= 0.9
          ? REASON_TEMPLATES.utilizationRisk.overloaded
          : signals.utilizationRisk >= 0.7
          ? REASON_TEMPLATES.utilizationRisk.stretched
          : signals.utilizationRisk >= 0.4
          ? REASON_TEMPLATES.utilizationRisk.balanced
          : REASON_TEMPLATES.utilizationRisk.underutilized,
    },
    {
      key: "projectCountRisk",
      value: signals.projectCountRisk,
      reason:
        input.activeProjectCount === null
          ? REASON_TEMPLATES.projectCountRisk.unknown
          : signals.projectCountRisk >= 0.9
          ? REASON_TEMPLATES.projectCountRisk.tooMany
          : signals.projectCountRisk >= 0.7
          ? REASON_TEMPLATES.projectCountRisk.high
          : signals.projectCountRisk >= 0.4
          ? REASON_TEMPLATES.projectCountRisk.moderate
          : REASON_TEMPLATES.projectCountRisk.manageable,
    },
    {
      key: "contextSwitchRisk",
      value: signals.contextSwitchRisk,
      reason:
        input.highPriorityProjectCount === null
          ? REASON_TEMPLATES.contextSwitchRisk.unknown
          : signals.contextSwitchRisk >= 0.8
          ? REASON_TEMPLATES.contextSwitchRisk.severe
          : signals.contextSwitchRisk >= 0.5
          ? REASON_TEMPLATES.contextSwitchRisk.high
          : signals.contextSwitchRisk >= 0.3
          ? REASON_TEMPLATES.contextSwitchRisk.moderate
          : REASON_TEMPLATES.contextSwitchRisk.low,
    },
  ];

  // Sort by risk value descending
  return signalEntries
    .sort((a, b) => b.value - a.value)
    .map((entry) => entry.reason);
}

/**
 * Main scoring function - computes employee load deterministically
 */
export function calculateEmployeeLoad(input: EmployeeLoadInput): EmployeeLoadResult {
  // Calculate individual signals
  const signals = {
    utilizationRisk: calculateUtilizationRisk(
      input.hoursLoggedThisWeek,
      input.weeklyCapacityHours
    ),
    projectCountRisk: calculateProjectCountRisk(input.activeProjectCount),
    contextSwitchRisk: calculateContextSwitchRisk(input.highPriorityProjectCount),
  };

  // Calculate weighted score
  const weightedSum =
    signals.utilizationRisk * WEIGHTS.utilization +
    signals.projectCountRisk * WEIGHTS.projectCount +
    signals.contextSwitchRisk * WEIGHTS.contextSwitch;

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
 * Helper to get load level from score
 */
export function getLoadLevel(score: number): "low" | "moderate" | "high" | "critical" {
  if (score < 30) return "low";
  if (score < 50) return "moderate";
  if (score < 70) return "high";
  return "critical";
}

/**
 * Helper to get load color from score
 */
export function getLoadColor(score: number): "green" | "yellow" | "orange" | "red" {
  if (score < 30) return "green";
  if (score < 50) return "yellow";
  if (score < 70) return "orange";
  return "red";
}
