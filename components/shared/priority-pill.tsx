import { cn } from "@/lib/utils";
import { AlertTriangle, ArrowDown, ArrowUp, Flame } from "lucide-react";

type PriorityType = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | "URGENT" | "SEV1" | "SEV2" | "SEV3" | "SEV4";

const priorityConfig: Record<PriorityType, { label: string; variant: string; icon: any }> = {
  LOW: {
    label: "Low",
    variant: "bg-slate-100 text-slate-600",
    icon: ArrowDown,
  },
  MEDIUM: {
    label: "Medium",
    variant: "bg-blue-100 text-blue-600",
    icon: null,
  },
  HIGH: {
    label: "High",
    variant: "bg-orange-100 text-orange-600",
    icon: ArrowUp,
  },
  CRITICAL: {
    label: "Critical",
    variant: "bg-red-100 text-red-600",
    icon: Flame,
  },
  URGENT: {
    label: "Urgent",
    variant: "bg-red-100 text-red-600",
    icon: AlertTriangle,
  },
  SEV1: {
    label: "SEV1",
    variant: "bg-red-100 text-red-600",
    icon: Flame,
  },
  SEV2: {
    label: "SEV2",
    variant: "bg-orange-100 text-orange-600",
    icon: AlertTriangle,
  },
  SEV3: {
    label: "SEV3",
    variant: "bg-yellow-100 text-yellow-600",
    icon: ArrowUp,
  },
  SEV4: {
    label: "SEV4",
    variant: "bg-slate-100 text-slate-600",
    icon: ArrowDown,
  },
};

interface PriorityPillProps {
  priority: string;
  className?: string;
  showIcon?: boolean;
}

export function PriorityPill({ priority, className, showIcon = true }: PriorityPillProps) {
  const config = priorityConfig[priority as PriorityType] || priorityConfig.MEDIUM;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        config.variant,
        className
      )}
    >
      {showIcon && Icon && <Icon className="h-3 w-3" />}
      {config.label}
    </span>
  );
}
