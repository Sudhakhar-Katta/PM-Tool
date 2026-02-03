"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  getAiInsights,
  runProjectRiskAnalysis,
  runIncidentSummary,
  runGoalAlignment,
} from "@/actions/ai";
import { getProjects } from "@/actions/projects";
import { getGoals } from "@/actions/goals";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sparkles,
  AlertTriangle,
  Target,
  TicketCheck,
  Clock,
  Loader2,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { formatRelative } from "@/lib/utils";

type Insights = Awaited<ReturnType<typeof getAiInsights>>;
type Project = Awaited<ReturnType<typeof getProjects>>[0];
type Goal = Awaited<ReturnType<typeof getGoals>>[0];

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insights | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [selectedGoal, setSelectedGoal] = useState<string>("");
  const [incidentSummary, setIncidentSummary] = useState<any>(null);
  const [projectRisk, setProjectRisk] = useState<any>(null);
  const [goalAlignment, setGoalAlignment] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const [insightsData, projectsData, goalsData] = await Promise.all([
        getAiInsights(),
        getProjects(),
        getGoals(),
      ]);
      setInsights(insightsData);
      setProjects(projectsData);
      setGoals(goalsData);
    } catch (error) {
      toast.error("Failed to load insights");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRunIncidentSummary() {
    startTransition(async () => {
      try {
        const result = await runIncidentSummary(30);
        if (result.success) {
          setIncidentSummary(result.data);
          toast.success("Incident summary generated");
        } else {
          toast.error(result.error || "Failed to generate summary");
        }
      } catch (error) {
        toast.error("Failed to generate summary");
      }
    });
  }

  async function handleRunProjectRisk() {
    if (!selectedProject) return;
    startTransition(async () => {
      try {
        const result = await runProjectRiskAnalysis(selectedProject);
        if (result.success) {
          setProjectRisk(result.data);
          toast.success("Risk analysis complete");
          loadData();
        } else {
          toast.error(result.error || "Failed to analyze risk");
        }
      } catch (error) {
        toast.error("Failed to analyze risk");
      }
    });
  }

  async function handleRunGoalAlignment() {
    if (!selectedGoal) return;
    startTransition(async () => {
      try {
        const result = await runGoalAlignment(selectedGoal);
        if (result.success) {
          setGoalAlignment(result.data);
          toast.success("Goal alignment analyzed");
          loadData();
        } else {
          toast.error(result.error || "Failed to analyze goal");
        }
      } catch (error) {
        toast.error("Failed to analyze goal");
      }
    });
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-purple-500" />
            AI Insights
          </h1>
          <p className="text-muted-foreground">
            AI-powered analysis across your operations
          </p>
        </div>
        <Button variant="outline" onClick={loadData}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              Projects at Risk
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{insights?.atRiskProjects.length || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="h-4 w-4 text-red-500" />
              Goals at Risk
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{insights?.atRiskGoals.length || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-500" />
              Recent AI Runs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{insights?.recentRuns.length || 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for different AI features */}
      <Tabs defaultValue="projects">
        <TabsList>
          <TabsTrigger value="projects">Project Risk</TabsTrigger>
          <TabsTrigger value="incidents">Incidents</TabsTrigger>
          <TabsTrigger value="goals">Goal Alignment</TabsTrigger>
        </TabsList>

        {/* Project Risk Tab */}
        <TabsContent value="projects" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Analyze Project Risk</CardTitle>
              <CardDescription>
                Get AI-powered risk analysis for any project
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger className="w-[300px]">
                    <SelectValue placeholder="Select a project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleRunProjectRisk} disabled={!selectedProject || isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Analyze
                </Button>
              </div>

              {projectRisk && (
                <div className="mt-4 p-4 rounded-lg bg-muted">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-lg font-semibold">Risk Score:</span>
                    <Badge
                      variant={
                        projectRisk.riskScore > 70
                          ? "destructive"
                          : projectRisk.riskScore > 40
                          ? "warning"
                          : "success"
                      }
                    >
                      {projectRisk.riskScore}/100
                    </Badge>
                  </div>
                  {projectRisk.aiInsight && (
                    <div className="space-y-3">
                      <p className="text-sm">{projectRisk.aiInsight.explanation}</p>
                      <div>
                        <p className="font-medium text-sm mb-1">Risk Factors:</p>
                        <ul className="text-sm text-muted-foreground list-disc list-inside">
                          {projectRisk.aiInsight.topRiskFactors.map((f: string, i: number) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium text-sm mb-1">Recommended Actions:</p>
                        <ul className="text-sm text-muted-foreground list-disc list-inside">
                          {projectRisk.aiInsight.nextActions.map((a: string, i: number) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* At Risk Projects List */}
          {insights && insights.atRiskProjects.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Projects Flagged as At Risk</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {insights.atRiskProjects.map((project) => (
                    <Link
                      key={project.id}
                      href={`/app/projects/${project.id}`}
                      className="flex items-center justify-between p-3 rounded border hover:bg-muted/50"
                    >
                      <div>
                        <p className="font-medium">{project.name}</p>
                        <p className="text-sm text-muted-foreground">{project.team.name}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={project.status} />
                        <Badge variant="destructive">Risk: {project.riskScore}</Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Incidents Tab */}
        <TabsContent value="incidents" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Incident Summary & Patterns</CardTitle>
              <CardDescription>
                Generate AI analysis of recent incidents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button onClick={handleRunIncidentSummary} disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Generate 30-Day Summary
              </Button>

              {incidentSummary && (
                <div className="mt-4 p-4 rounded-lg bg-muted space-y-4">
                  <p className="text-sm">{incidentSummary.summary}</p>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="font-medium">Total Incidents</p>
                      <p className="text-muted-foreground">{incidentSummary.totalIncidents}</p>
                    </div>
                    <div>
                      <p className="font-medium">Avg Duration</p>
                      <p className="text-muted-foreground">
                        {incidentSummary.avgDurationMinutes
                          ? `${incidentSummary.avgDurationMinutes} min`
                          : "N/A"}
                      </p>
                    </div>
                  </div>
                  {incidentSummary.patterns.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-1">Patterns Detected:</p>
                      <ul className="text-sm text-muted-foreground list-disc list-inside">
                        {incidentSummary.patterns.map((p: string, i: number) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {incidentSummary.recommendations.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-1">Recommendations:</p>
                      <ul className="text-sm text-muted-foreground list-disc list-inside">
                        {incidentSummary.recommendations.map((r: string, i: number) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Goals Tab */}
        <TabsContent value="goals" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Analyze Goal Alignment</CardTitle>
              <CardDescription>
                Check how projects align with your goals
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Select value={selectedGoal} onValueChange={setSelectedGoal}>
                  <SelectTrigger className="w-[300px]">
                    <SelectValue placeholder="Select a goal" />
                  </SelectTrigger>
                  <SelectContent>
                    {goals.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleRunGoalAlignment} disabled={!selectedGoal || isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Analyze
                </Button>
              </div>

              {goalAlignment && (
                <div className="mt-4 p-4 rounded-lg bg-muted space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Alignment Score:</span>
                    <Badge
                      variant={
                        goalAlignment.alignmentScore > 70
                          ? "success"
                          : goalAlignment.alignmentScore > 40
                          ? "warning"
                          : "destructive"
                      }
                    >
                      {goalAlignment.alignmentScore}/100
                    </Badge>
                    {goalAlignment.isAtRisk && (
                      <Badge variant="destructive">At Risk</Badge>
                    )}
                  </div>
                  <p className="text-sm">{goalAlignment.progressSummary}</p>
                  {goalAlignment.recommendations.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-1">Recommendations:</p>
                      <ul className="text-sm text-muted-foreground list-disc list-inside">
                        {goalAlignment.recommendations.map((r: string, i: number) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* At Risk Goals List */}
          {insights && insights.atRiskGoals.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Goals Flagged as At Risk</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {insights.atRiskGoals.map((goal) => (
                    <Link
                      key={goal.id}
                      href={`/app/goals/${goal.id}`}
                      className="flex items-center justify-between p-3 rounded border hover:bg-muted/50"
                    >
                      <div>
                        <p className="font-medium">{goal.title}</p>
                        <p className="text-sm text-muted-foreground">{goal.ownerTeam.name}</p>
                      </div>
                      <StatusBadge status={goal.status} />
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
