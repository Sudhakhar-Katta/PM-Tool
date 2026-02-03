import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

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
  // Project statuses
  PLANNING: { label: "Planning", variant: "bg-slate-100 text-slate-700" },
  IN_PROGRESS: { label: "In Progress", variant: "bg-blue-100 text-blue-700" },
  ON_HOLD: { label: "On Hold", variant: "bg-yellow-100 text-yellow-700" },
  COMPLETED: { label: "Completed", variant: "bg-green-100 text-green-700" },
  CANCELLED: { label: "Cancelled", variant: "bg-gray-100 text-gray-700" },

  // Ticket statuses
  OPEN: { label: "Open", variant: "bg-blue-100 text-blue-700" },
  WAITING_ON_CUSTOMER: { label: "Waiting", variant: "bg-yellow-100 text-yellow-700" },
  RESOLVED: { label: "Resolved", variant: "bg-green-100 text-green-700" },
  CLOSED: { label: "Closed", variant: "bg-gray-100 text-gray-700" },

  // Incident statuses
  INVESTIGATING: { label: "Investigating", variant: "bg-red-100 text-red-700" },
  IDENTIFIED: { label: "Identified", variant: "bg-orange-100 text-orange-700" },
  MONITORING: { label: "Monitoring", variant: "bg-blue-100 text-blue-700" },

  // Goal statuses
  NOT_STARTED: { label: "Not Started", variant: "bg-slate-100 text-slate-700" },
  AT_RISK: { label: "At Risk", variant: "bg-red-100 text-red-700" },
  MISSED: { label: "Missed", variant: "bg-gray-100 text-gray-700" },

  // Employee statuses
  ACTIVE: { label: "Active", variant: "bg-green-100 text-green-700" },
  ON_LEAVE: { label: "On Leave", variant: "bg-yellow-100 text-yellow-700" },
  INACTIVE: { label: "Inactive", variant: "bg-gray-100 text-gray-700" },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status as StatusType] || { label: status, variant: "bg-gray-100 text-gray-700" };

  return (
    <Badge className={cn("font-medium border-0", config.variant, className)}>
      {config.label}
    </Badge>
  );
}
