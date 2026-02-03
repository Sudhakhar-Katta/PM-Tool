"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getGoals, createGoal, deleteGoal } from "@/actions/goals";
import { getTeams } from "@/actions/teams";
import { getProjects } from "@/actions/projects";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Target, MoreHorizontal, Loader2, Download } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

type Goal = Awaited<ReturnType<typeof getGoals>>[0];
type Team = Awaited<ReturnType<typeof getTeams>>[0];
type Project = Awaited<ReturnType<typeof getProjects>>[0];

export default function GoalsPage() {
  const router = useRouter();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteGoalId, setDeleteGoalId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const [goalsData, teamsData, projectsData] = await Promise.all([
        getGoals(),
        getTeams(),
        getProjects(),
      ]);
      setGoals(goalsData);
      setTeams(teamsData);
      setProjects(projectsData);
    } catch (error) {
      toast.error("Failed to load goals");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const monthStr = formData.get("month") as string;
    const month = new Date(monthStr + "-01");

    startTransition(async () => {
      try {
        await createGoal({
          title: formData.get("title") as string,
          description: formData.get("description") as string,
          ownerTeamId: formData.get("ownerTeamId") as string,
          metricTarget: formData.get("metricTarget") as string,
          month,
          status: "NOT_STARTED",
          area: formData.get("area") as string,
          priority: parseInt(formData.get("priority") as string) || null,
          baName: formData.get("baName") as string,
          projectId: formData.get("projectId") as string || null,
          adoNumber: formData.get("adoNumber") as string,
          beforePercent: parseFloat(formData.get("beforePercent") as string) || null,
          afterPercent: parseFloat(formData.get("afterPercent") as string) || null,
          qaGoals: formData.get("qaGoals") as string,
        });
        toast.success("Goal created successfully");
        setIsCreateOpen(false);
        loadData();
      } catch (error) {
        toast.error("Failed to create goal");
      }
    });
  }

  async function handleDelete() {
    if (!deleteGoalId) return;

    startTransition(async () => {
      try {
        await deleteGoal(deleteGoalId);
        toast.success("Goal deleted successfully");
        setDeleteGoalId(null);
        loadData();
      } catch (error) {
        toast.error("Failed to delete goal");
      }
    });
  }

  function handleDownloadCSV() {
    const headers = ["Area", "Priority", "BA", "Project", "ADO", "Goal", "Before %", "After %", "Status", "QA Goals"];
    const rows = goals.map((g) => [
      (g as any).area || "",
      (g as any).priority || "",
      (g as any).baName || "",
      (g as any).project?.name || "",
      (g as any).adoNumber || "",
      g.title,
      (g as any).beforePercent || "",
      (g as any).afterPercent || "",
      g.status,
      (g as any).qaGoals || "",
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `monthly-goals-${format(new Date(), "yyyy-MM")}.csv`;
    a.click();
  }

  const filteredGoals = goals.filter(
    (g) =>
      g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (g as any).area?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (g as any).adoNumber?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Monthly Goals"
          description="Track team objectives and key results"
          action={{ label: "Add Goal", onClick: () => {} }}
        />
        <TableSkeleton />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Monthly Goals"
        description="Track team objectives and key results"
        action={{ label: "Add Goal", onClick: () => setIsCreateOpen(true) }}
      >
        <Input
          placeholder="Search by area, BA, ADO, status..."
          className="w-[250px]"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Button variant="outline" onClick={handleDownloadCSV}>
          <Download className="h-4 w-4 mr-2" />
          Download CSV
        </Button>
      </PageHeader>

      {goals.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={Target}
              title="No goals yet"
              description="Set monthly goals to track your team's progress."
              action={{
                label: "Add Goal",
                onClick: () => setIsCreateOpen(true),
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Area</TableHead>
                  <TableHead className="w-[60px]">Priority</TableHead>
                  <TableHead>BA</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>ADO</TableHead>
                  <TableHead className="min-w-[200px]">Goal</TableHead>
                  <TableHead className="w-[100px]">Before %</TableHead>
                  <TableHead className="w-[100px]">After %</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>QA Goals</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGoals.map((goal) => {
                  const beforePct = (goal as any).beforePercent || 0;
                  const afterPct = (goal as any).afterPercent || 0;
                  return (
                    <TableRow key={goal.id}>
                      <TableCell className="font-medium">
                        {(goal as any).area || "-"}
                      </TableCell>
                      <TableCell className="text-center">
                        {(goal as any).priority || "-"}
                      </TableCell>
                      <TableCell>{(goal as any).baName || "-"}</TableCell>
                      <TableCell>
                        {(goal as any).project ? (
                          <Link
                            href={`/app/projects/${(goal as any).project.id}`}
                            className="text-primary hover:underline"
                          >
                            {(goal as any).project.name}
                          </Link>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        {(goal as any).adoNumber ? (
                          <span className="font-mono text-sm bg-muted px-2 py-0.5 rounded">
                            {(goal as any).adoNumber}
                          </span>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/app/goals/${goal.id}`}
                          className="hover:underline"
                        >
                          {goal.title}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{beforePct}%</span>
                          </div>
                          <Progress value={beforePct} className="h-2" />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{afterPct}%</span>
                          </div>
                          <Progress
                            value={afterPct}
                            className="h-2 [&>div]:bg-green-500"
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={goal.status} />
                      </TableCell>
                      <TableCell className="max-w-[150px] truncate text-sm text-muted-foreground">
                        {(goal as any).qaGoals || "-"}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => router.push(`/app/goals/${goal.id}`)}
                            >
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => setDeleteGoalId(goal.id)}
                            >
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Goal</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="area">Area</Label>
                <Input id="area" name="area" placeholder="e.g., Finance, Marketing, Operations" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Input id="priority" name="priority" type="number" min="1" max="10" placeholder="1" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="baName">BA (Business Analyst)</Label>
                <Input id="baName" name="baName" placeholder="Analyst name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="projectId">Project</Label>
                <Select name="projectId">
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="adoNumber">ADO #</Label>
                <Input id="adoNumber" name="adoNumber" placeholder="ADO-1234" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ownerTeamId">Owner Team</Label>
                <Select name="ownerTeamId" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select team" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((team) => (
                      <SelectItem key={team.id} value={team.id}>
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="title">Goal</Label>
                <Textarea id="title" name="title" placeholder="Goal description" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="beforePercent">Before %</Label>
                <Input id="beforePercent" name="beforePercent" type="number" min="0" max="100" placeholder="0" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="afterPercent">After %</Label>
                <Input id="afterPercent" name="afterPercent" type="number" min="0" max="100" placeholder="100" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="month">Month</Label>
                <Input
                  id="month"
                  name="month"
                  type="month"
                  defaultValue={format(new Date(), "yyyy-MM")}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="metricTarget">Target Metric</Label>
                <Input id="metricTarget" name="metricTarget" placeholder="e.g., Reduce MTTR by 20%" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="qaGoals">QA Goals</Label>
                <Textarea id="qaGoals" name="qaGoals" placeholder="Quality assurance goals and criteria" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Textarea id="description" name="description" placeholder="Additional details" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteGoalId}
        onOpenChange={() => setDeleteGoalId(null)}
        title="Delete Goal"
        description="Are you sure you want to delete this goal?"
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
