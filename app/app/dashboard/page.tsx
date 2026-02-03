import { Suspense } from "react";
import { getDashboardData } from "@/actions/dashboard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityPill } from "@/components/shared/priority-pill";
import {
  AlertTriangle,
  Clock,
  FolderKanban,
  Target,
  TicketCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";

async function DashboardContent() {
  const data = await getDashboardData();

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Projects at Risk</CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.projectsAtRisk.length}</div>
            <p className="text-xs text-muted-foreground">
              requiring attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Incidents (7d)</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.incidents.last7Days}</div>
            <p className="text-xs text-muted-foreground">
              MTTR: {data.incidents.mttr7Days}h
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Tickets</CardTitle>
            <TicketCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.support.total}</div>
            <p className="text-xs text-muted-foreground">
              {data.support.byPriority.urgent + data.support.byPriority.high} high priority
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Capacity</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.capacity.percentage}%</div>
            <Progress value={data.capacity.percentage} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* Projects at Risk */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Projects at Risk
            </CardTitle>
            <CardDescription>Top projects requiring immediate attention</CardDescription>
          </CardHeader>
          <CardContent>
            {data.projectsAtRisk.length === 0 ? (
              <p className="text-center py-6 text-muted-foreground">
                No projects at risk. Great work!
              </p>
            ) : (
              <div className="space-y-4">
                {data.projectsAtRisk.map((project) => (
                  <Link
                    key={project.id}
                    href={`/app/projects/${project.id}`}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <p className="font-medium">{project.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {project.team.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={project.status} />
                      <div className="flex items-center gap-1">
                        <div
                          className={`h-2 w-2 rounded-full ${
                            project.riskScore > 70
                              ? "bg-red-500"
                              : project.riskScore > 50
                              ? "bg-orange-500"
                              : "bg-yellow-500"
                          }`}
                        />
                        <span className="text-sm font-medium">{project.riskScore}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Support Backlog */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TicketCheck className="h-5 w-5 text-blue-500" />
              Support Backlog
            </CardTitle>
            <CardDescription>Open tickets by priority</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PriorityPill priority="URGENT" />
                </div>
                <span className="font-bold">{data.support.byPriority.urgent}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PriorityPill priority="HIGH" />
                </div>
                <span className="font-bold">{data.support.byPriority.high}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PriorityPill priority="MEDIUM" />
                </div>
                <span className="font-bold">{data.support.byPriority.medium}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PriorityPill priority="LOW" />
                </div>
                <span className="font-bold">{data.support.byPriority.low}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Incident Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-purple-500" />
              Incident Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Last 7 Days</p>
                <p className="text-2xl font-bold">{data.incidents.last7Days}</p>
                <p className="text-xs text-muted-foreground">
                  MTTR: {data.incidents.mttr7Days}h
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Last 30 Days</p>
                <p className="text-2xl font-bold">{data.incidents.last30Days}</p>
                <p className="text-xs text-muted-foreground">
                  MTTR: {data.incidents.mttr30Days}h
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Goals at Risk */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-green-500" />
              Goals This Month
            </CardTitle>
            <CardDescription>
              {data.goals.atRisk} of {data.goals.total} goals at risk
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.goals.list.length === 0 ? (
              <p className="text-center py-4 text-muted-foreground">
                All goals on track!
              </p>
            ) : (
              <div className="space-y-3">
                {data.goals.list.slice(0, 3).map((goal) => (
                  <Link
                    key={goal.id}
                    href={`/app/goals/${goal.id}`}
                    className="flex items-center justify-between p-2 rounded border hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium text-sm">{goal.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {goal.ownerTeam.name}
                      </p>
                    </div>
                    <StatusBadge status={goal.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your organization's operations
        </p>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
