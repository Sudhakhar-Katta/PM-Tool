"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { getGoal, updateGoal } from "@/actions/goals";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Calendar, Target, Users } from "lucide-react";
import { format } from "date-fns";

type Goal = Awaited<ReturnType<typeof getGoal>>;

export default function GoalDetailPage() {
  const params = useParams();
  const [goal, setGoal] = useState<Goal>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    loadGoal();
  }, [params.id]);

  async function loadGoal() {
    setIsLoading(true);
    try {
      const data = await getGoal(params.id as string);
      setGoal(data);
    } catch (error) {
      toast.error("Failed to load goal");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStatusChange(status: string) {
    startTransition(async () => {
      try {
        await updateGoal(params.id as string, { status: status as any });
        toast.success("Status updated");
        loadGoal();
      } catch (error) {
        toast.error("Failed to update status");
      }
    });
  }

  if (isLoading || !goal) {
    return <div className="animate-pulse">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/app/goals">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{goal.title}</h1>
            <p className="text-muted-foreground">{goal.ownerTeam.name}</p>
          </div>
        </div>
        <Select value={goal.status} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NOT_STARTED">Not Started</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="AT_RISK">At Risk</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="MISSED">Missed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Info Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <StatusBadge status={goal.status} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Month</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            {format(new Date(goal.month), "MMMM yyyy")}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Target</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Target className="h-4 w-4 text-muted-foreground" />
            {goal.metricTarget || "Not set"}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Owner Team</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <Link href={`/app/teams/${goal.ownerTeam.id}`} className="hover:underline">
              {goal.ownerTeam.name}
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Description */}
      {goal.description && (
        <Card>
          <CardHeader>
            <CardTitle>Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground whitespace-pre-wrap">{goal.description}</p>
          </CardContent>
        </Card>
      )}

      {/* AI Progress Summary */}
      {goal.aiProgressSummary && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-purple-500" />
              AI Progress Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{goal.aiProgressSummary}</p>
          </CardContent>
        </Card>
      )}

      {/* Related Projects */}
      <Card>
        <CardHeader>
          <CardTitle>Related Projects</CardTitle>
        </CardHeader>
        <CardContent>
          {goal.ownerTeam.projects.length === 0 ? (
            <p className="text-muted-foreground">No projects for this team</p>
          ) : (
            <div className="space-y-3">
              {goal.ownerTeam.projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/app/projects/${project.id}`}
                  className="flex items-center justify-between p-3 rounded border hover:bg-muted/50"
                >
                  <div>
                    <p className="font-medium">{project.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {project.status.replace("_", " ")}
                    </p>
                  </div>
                  <StatusBadge status={project.status} />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
