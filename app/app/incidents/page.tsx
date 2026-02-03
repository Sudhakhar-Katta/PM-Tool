"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getIncidents, createIncident, deleteIncident } from "@/actions/incidents";
import { getTeams } from "@/actions/teams";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityPill } from "@/components/shared/priority-pill";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { AlertTriangle, MoreHorizontal, Loader2, Download } from "lucide-react";
import Link from "next/link";
import { format, differenceInMinutes } from "date-fns";

type Incident = Awaited<ReturnType<typeof getIncidents>>[0];
type Team = Awaited<ReturnType<typeof getTeams>>[0];

export default function IncidentsPage() {
  const router = useRouter();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteIncidentId, setDeleteIncidentId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadData();
  }, [filterSeverity]);

  async function loadData() {
    setIsLoading(true);
    try {
      const [incidentsData, teamsData] = await Promise.all([
        getIncidents(filterSeverity !== "all" ? { severity: filterSeverity } : undefined),
        getTeams(),
      ]);
      setIncidents(incidentsData);
      setTeams(teamsData);
    } catch (error) {
      toast.error("Failed to load incidents");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await createIncident({
          title: formData.get("title") as string,
          system: formData.get("system") as string,
          severity: formData.get("severity") as string,
          status: "INVESTIGATING",
          startedAt: new Date(formData.get("startedAt") as string),
          endedAt: formData.get("endedAt") ? new Date(formData.get("endedAt") as string) : null,
          impact: formData.get("impact") as string,
          // Additional fields from btis
          ticketNumber: formData.get("ticketNumber") as string,
          teamId: formData.get("teamId") as string || null,
          downtimeHours: parseFloat(formData.get("downtimeHours") as string) || null,
          impactDollars: parseFloat(formData.get("impactDollars") as string) || null,
          impactCategory: formData.get("impactCategory") as string,
          lobsImpacted: formData.get("lobsImpacted") as string,
          businessImpact: formData.get("businessImpact") as string,
          rcCategory: formData.get("rcCategory") as string,
        });
        toast.success("Incident reported successfully");
        setIsCreateOpen(false);
        loadData();
      } catch (error) {
        toast.error("Failed to report incident");
      }
    });
  }

  async function handleDelete() {
    if (!deleteIncidentId) return;

    startTransition(async () => {
      try {
        await deleteIncident(deleteIncidentId);
        toast.success("Incident deleted successfully");
        setDeleteIncidentId(null);
        loadData();
      } catch (error) {
        toast.error("Failed to delete incident");
      }
    });
  }

  function handleDownloadCSV() {
    const headers = ["Ticket #", "Title", "Service/Container", "Severity", "Status", "Team Responsible", "Started", "Downtime (hrs)", "Impact ($)", "Impact Category", "LOBs Impacted", "RC Category"];
    const rows = incidents.map((i) => [
      (i as any).ticketNumber || "",
      i.title,
      i.system,
      i.severity,
      i.status,
      (i as any).team?.name || "",
      format(new Date(i.startedAt), "yyyy-MM-dd HH:mm"),
      (i as any).downtimeHours || "",
      (i as any).impactDollars || "",
      (i as any).impactCategory || "",
      (i as any).lobsImpacted || "",
      (i as any).rcCategory || "",
    ]);

    const csv = [headers, ...rows].map((row) => row.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `production-downtime-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  }

  const filteredIncidents = incidents.filter(
    (i) =>
      i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.system.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (i as any).ticketNumber?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Production Downtime"
          description="Track and resolve production incidents"
          action={{ label: "Report Incident", onClick: () => {} }}
        />
        <TableSkeleton />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Production Downtime"
        description="Track and resolve production incidents"
        action={{ label: "Report Incident", onClick: () => setIsCreateOpen(true) }}
      >
        <Input
          placeholder="Search by title, system, ticket #..."
          className="w-[250px]"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select value={filterSeverity} onValueChange={setFilterSeverity}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="All Severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severity</SelectItem>
            <SelectItem value="SEV1">SEV1 - Critical</SelectItem>
            <SelectItem value="SEV2">SEV2 - High</SelectItem>
            <SelectItem value="SEV3">SEV3 - Medium</SelectItem>
            <SelectItem value="SEV4">SEV4 - Low</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={handleDownloadCSV}>
          <Download className="h-4 w-4 mr-2" />
          Download CSV
        </Button>
      </PageHeader>

      {incidents.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={AlertTriangle}
              title="No incidents"
              description="Great job! No production incidents to report."
              action={{
                label: "Report Incident",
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
                  <TableHead>Ticket #</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Service/Container</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Downtime (hrs)</TableHead>
                  <TableHead>Impact ($)</TableHead>
                  <TableHead>Impact Category</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredIncidents.map((incident) => (
                  <TableRow key={incident.id}>
                    <TableCell>
                      {(incident as any).ticketNumber ? (
                        <span className="font-mono text-sm bg-muted px-2 py-0.5 rounded">
                          {(incident as any).ticketNumber}
                        </span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/app/incidents/${incident.id}`}
                        className="font-medium hover:underline"
                      >
                        {incident.title}
                      </Link>
                    </TableCell>
                    <TableCell>{incident.system}</TableCell>
                    <TableCell>
                      <PriorityPill priority={incident.severity} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={incident.status} />
                    </TableCell>
                    <TableCell>
                      {(incident as any).team ? (
                        <Link
                          href={`/app/teams/${(incident as any).team.id}`}
                          className="text-primary hover:underline"
                        >
                          {(incident as any).team.name}
                        </Link>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {format(new Date(incident.startedAt), "MMM d, HH:mm")}
                    </TableCell>
                    <TableCell>
                      {(incident as any).downtimeHours?.toFixed(1) || "-"}
                    </TableCell>
                    <TableCell>
                      {(incident as any).impactDollars ? (
                        <span className="text-destructive font-medium">
                          ${(incident as any).impactDollars.toLocaleString()}
                        </span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>{(incident as any).impactCategory || "-"}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => router.push(`/app/incidents/${incident.id}`)}
                          >
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteIncidentId(incident.id)}
                          >
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Report Incident</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="ticketNumber">Ticket or ADO #</Label>
                <Input id="ticketNumber" name="ticketNumber" placeholder="ADO-12345" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="severity">Severity</Label>
                <Select name="severity" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select severity" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SEV1">SEV1 - Critical</SelectItem>
                    <SelectItem value="SEV2">SEV2 - High</SelectItem>
                    <SelectItem value="SEV3">SEV3 - Medium</SelectItem>
                    <SelectItem value="SEV4">SEV4 - Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" placeholder="Brief description of the incident" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="system">Service/Container</Label>
                <Input id="system" name="system" placeholder="Affected system or service" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="teamId">Team Responsible</Label>
                <Select name="teamId">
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
              <div className="space-y-2">
                <Label htmlFor="startedAt">Started At</Label>
                <Input
                  id="startedAt"
                  name="startedAt"
                  type="datetime-local"
                  defaultValue={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endedAt">Ended At (optional)</Label>
                <Input id="endedAt" name="endedAt" type="datetime-local" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="downtimeHours">Total Downtime (hrs)</Label>
                <Input id="downtimeHours" name="downtimeHours" type="number" step="0.5" placeholder="2.5" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="impactDollars">Business Impact ($)</Label>
                <Input id="impactDollars" name="impactDollars" type="number" placeholder="10000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="impactCategory">Impact Category</Label>
                <Input id="impactCategory" name="impactCategory" placeholder="e.g., Agents, BTIS Staff" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lobsImpacted">LOBs Impacted (comma-separated)</Label>
                <Input id="lobsImpacted" name="lobsImpacted" placeholder="Sales, Support" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="businessImpact">Business Impact Description</Label>
                <Textarea id="businessImpact" name="businessImpact" placeholder="Describe the business impact" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rcCategory">RC Category</Label>
                <Select name="rcCategory">
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Category A">Category A</SelectItem>
                    <SelectItem value="Category B">Category B</SelectItem>
                    <SelectItem value="Category C">Category C</SelectItem>
                    <SelectItem value="Category D">Category D</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="impact">Initial Impact Description</Label>
                <Input id="impact" name="impact" placeholder="Short impact summary" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Report
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteIncidentId}
        onOpenChange={() => setDeleteIncidentId(null)}
        title="Delete Incident"
        description="Are you sure you want to delete this incident?"
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
