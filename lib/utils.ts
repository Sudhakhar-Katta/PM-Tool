import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, differenceInDays, differenceInHours } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  return format(new Date(date), "MMM d, yyyy");
}

export function formatDateTime(date: Date | string): string {
  return format(new Date(date), "MMM d, yyyy h:mm a");
}

export function formatRelative(date: Date | string): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function calculateMTTR(incidents: { startedAt: Date; endedAt: Date | null }[]): number {
  const resolved = incidents.filter((i) => i.endedAt);
  if (resolved.length === 0) return 0;
  
  const totalHours = resolved.reduce((acc, i) => {
    return acc + differenceInHours(new Date(i.endedAt!), new Date(i.startedAt));
  }, 0);
  
  return Math.round(totalHours / resolved.length);
}

export function daysUntilDeadline(deadline: Date | string | null): number | null {
  if (!deadline) return null;
  return differenceInDays(new Date(deadline), new Date());
}

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "...";
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function calculateRiskScore(
  deadline: Date | null,
  status: string,
  lastUpdateDaysAgo: number,
  timesheetLoad: number // percentage of capacity used
): number {
  let score = 0;

  // Deadline proximity (0-40 points)
  if (deadline) {
    const daysLeft = daysUntilDeadline(deadline);
    if (daysLeft !== null) {
      if (daysLeft < 0) score += 40; // Overdue
      else if (daysLeft < 7) score += 30;
      else if (daysLeft < 14) score += 20;
      else if (daysLeft < 30) score += 10;
    }
  }

  // Status (0-20 points)
  if (status === "ON_HOLD") score += 20;
  else if (status === "PLANNING" && deadline && daysUntilDeadline(deadline)! < 14) score += 15;

  // Update frequency (0-25 points)
  if (lastUpdateDaysAgo > 14) score += 25;
  else if (lastUpdateDaysAgo > 7) score += 15;
  else if (lastUpdateDaysAgo > 3) score += 5;

  // Timesheet load (0-15 points)
  if (timesheetLoad < 20) score += 15; // Under-resourced
  else if (timesheetLoad > 120) score += 10; // Over-allocated

  return Math.min(100, score);
}
