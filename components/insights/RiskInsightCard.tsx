"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  AlertTriangle,
  CheckCircle,
  Info,
  Lightbulb,
  Loader2,
  MessageCircleQuestion,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ============================================================================
// Types
// ============================================================================

export type RiskInsightCardProps = {
  title: string;
  entityName?: string;
  score: number;
  confidence: "Low" | "Medium" | "High";
  reasons: string[];
  signals?: Record<string, number>;
  scoreType: "project_risk" | "employee_load";
  onRequestAiSuggestions?: () => Promise<{
    summary: string;
    suggestedActions: string[];
    questionsToAsk: string[];
  }>;
  className?: string;
};

// ============================================================================
// Helper Functions
// ============================================================================

function getScoreColor(score: number): {
  bg: string;
  text: string;
  ring: string;
  label: string;
} {
  if (score < 40) {
    return {
      bg: "bg-green-100",
      text: "text-green-700",
      ring: "ring-green-500",
      label: "Low Risk",
    };
  }
  if (score < 70) {
    return {
      bg: "bg-yellow-100",
      text: "text-yellow-700",
      ring: "ring-yellow-500",
      label: "Medium Risk",
    };
  }
  return {
    bg: "bg-red-100",
    text: "text-red-700",
    ring: "ring-red-500",
    label: "High Risk",
  };
}

function getConfidenceBadgeVariant(confidence: "Low" | "Medium" | "High") {
  switch (confidence) {
    case "High":
      return "bg-blue-100 text-blue-700";
    case "Medium":
      return "bg-slate-100 text-slate-700";
    case "Low":
      return "bg-orange-100 text-orange-700";
  }
}

function formatSignalName(key: string): string {
  const mapping: Record<string, string> = {
    deadlineRisk: "Deadline",
    stalenessRisk: "Updates",
    statusRisk: "Status",
    capacityRisk: "Capacity",
    priorityRisk: "Priority",
    utilizationRisk: "Utilization",
    projectCountRisk: "Projects",
    contextSwitchRisk: "Context Switch",
  };
  return mapping[key] || key;
}

// ============================================================================
// Sub-Components
// ============================================================================

function ScoreCircle({ score }: { score: number }) {
  const colors = getScoreColor(score);
  const circumference = 2 * Math.PI * 36;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-24 h-24">
      <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 80 80">
        {/* Background circle */}
        <circle
          cx="40"
          cy="40"
          r="36"
          strokeWidth="6"
          fill="none"
          className="stroke-slate-200"
        />
        {/* Progress circle */}
        <circle
          cx="40"
          cy="40"
          r="36"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          className={cn(
            "transition-all duration-500",
            score < 40
              ? "stroke-green-500"
              : score < 70
              ? "stroke-yellow-500"
              : "stroke-red-500"
          )}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("text-2xl font-bold", colors.text)}>{score}</span>
        <span className="text-xs text-muted-foreground">/ 100</span>
      </div>
    </div>
  );
}

function SignalBar({ name, value }: { name: string; value: number }) {
  const percentage = Math.round(value * 100);
  const colorClass =
    value < 0.4
      ? "bg-green-500"
      : value < 0.7
      ? "bg-yellow-500"
      : "bg-red-500";

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{name}</span>
        <span className="font-medium">{percentage}%</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", colorClass)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function RiskInsightCard({
  title,
  entityName,
  score,
  confidence,
  reasons,
  signals,
  scoreType,
  onRequestAiSuggestions,
  className,
}: RiskInsightCardProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{
    summary: string;
    suggestedActions: string[];
    questionsToAsk: string[];
  } | null>(null);

  const colors = getScoreColor(score);
  const typeLabel = scoreType === "project_risk" ? "Risk" : "Load";

  const handleRequestSuggestions = async () => {
    if (!onRequestAiSuggestions) return;

    setIsLoading(true);
    try {
      const suggestions = await onRequestAiSuggestions();
      setAiSuggestions(suggestions);
      setIsDialogOpen(true);
    } catch (error) {
      console.error("Failed to get AI suggestions:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{title}</CardTitle>
            {entityName && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {entityName}
              </p>
            )}
          </div>
          <Badge className={cn("font-medium", getConfidenceBadgeVariant(confidence))}>
            {confidence} Confidence
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Score Display */}
        <div className="flex items-center gap-6">
          <ScoreCircle score={score} />
          <div className="flex-1 space-y-2">
            <div
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium",
                colors.bg,
                colors.text
              )}
            >
              {score < 40 ? (
                <CheckCircle className="h-4 w-4" />
              ) : score < 70 ? (
                <Info className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              {colors.label}
            </div>
            <p className="text-sm text-muted-foreground">
              {scoreType === "project_risk"
                ? "Overall project health indicator"
                : "Employee workload assessment"}
            </p>
          </div>
        </div>

        <Separator />

        {/* Reasons */}
        <div>
          <h4 className="text-sm font-medium mb-2 flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            Key Factors
          </h4>
          <ul className="space-y-1.5">
            {reasons.map((reason, index) => (
              <li
                key={index}
                className="text-sm text-muted-foreground flex items-start gap-2"
              >
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-400 flex-shrink-0" />
                {reason}
              </li>
            ))}
          </ul>
        </div>

        {/* Signal Breakdown */}
        {signals && Object.keys(signals).length > 0 && (
          <>
            <Separator />
            <div>
              <h4 className="text-sm font-medium mb-3">Signal Breakdown</h4>
              <div className="space-y-2.5">
                {Object.entries(signals).map(([key, value]) => (
                  <SignalBar key={key} name={formatSignalName(key)} value={value} />
                ))}
              </div>
            </div>
          </>
        )}

        {/* AI Suggestions Button */}
        {onRequestAiSuggestions && (
          <>
            <Separator />
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleRequestSuggestions}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Getting AI Suggestions...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      AI Suggestions
                    </>
                  )}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    AI-Powered Insights
                  </DialogTitle>
                  <DialogDescription>
                    Recommendations based on the {typeLabel.toLowerCase()} score of{" "}
                    {score}/100
                  </DialogDescription>
                </DialogHeader>

                {aiSuggestions && (
                  <div className="space-y-4 mt-2">
                    {/* Summary */}
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm">{aiSuggestions.summary}</p>
                    </div>

                    {/* Suggested Actions */}
                    <div>
                      <h4 className="text-sm font-medium mb-2 flex items-center gap-1.5">
                        <Lightbulb className="h-4 w-4 text-yellow-500" />
                        Suggested Actions
                      </h4>
                      <ul className="space-y-2">
                        {aiSuggestions.suggestedActions.map((action, index) => (
                          <li
                            key={index}
                            className="text-sm flex items-start gap-2 pl-1"
                          >
                            <span className="font-medium text-primary">
                              {index + 1}.
                            </span>
                            {action}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Questions to Ask */}
                    <div>
                      <h4 className="text-sm font-medium mb-2 flex items-center gap-1.5">
                        <MessageCircleQuestion className="h-4 w-4 text-blue-500" />
                        Questions to Ask
                      </h4>
                      <ul className="space-y-2">
                        {aiSuggestions.questionsToAsk.map((question, index) => (
                          <li
                            key={index}
                            className="text-sm text-muted-foreground italic"
                          >
                            "{question}"
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Compact Variant for Lists/Tables
// ============================================================================

export type RiskScoreBadgeProps = {
  score: number;
  showLabel?: boolean;
  size?: "sm" | "md";
};

export function RiskScoreBadge({
  score,
  showLabel = false,
  size = "md",
}: RiskScoreBadgeProps) {
  const colors = getScoreColor(score);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        colors.bg,
        colors.text,
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm"
      )}
    >
      <span>{score}</span>
      {showLabel && <span className="text-xs opacity-75">/ 100</span>}
    </div>
  );
}
