"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { getReportLinks, createReportLink, deleteReportLink } from "@/actions/reports";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { BarChart3, Download, ExternalLink, Loader2, MoreHorizontal } from "lucide-react";
import { format } from "date-fns";

type Report = Awaited<ReturnType<typeof getReportLinks>>[0];

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteReportId, setDeleteReportId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    setIsLoading(true);
    try {
      const data = await getReportLinks();
      setReports(data);
    } catch (error) {
      toast.error("Failed to load reports");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await createReportLink({
          title: formData.get("title") as string,
          url: formData.get("url") as string,
          description: formData.get("description") as string,
          stream: formData.get("stream") as string,
          workspace: formData.get("workspace") as string,
          pages: parseInt(formData.get("pages") as string) || null,
          sources: formData.get("sources") as string,
          schemaName: formData.get("schemaName") as string,
          schedule: formData.get("schedule") as string,
          frequency: formData.get("frequency") as string,
          lob: formData.get("lob") as string,
          stakeholder: formData.get("stakeholder") as string,
          isActive: formData.get("isActive") === "true",
        });
        toast.success("Report added successfully");
        setIsCreateOpen(false);
        loadReports();
      } catch (error) {
        toast.error("Failed to add report");
      }
    });
  }

  async function handleDelete() {
    if (!deleteReportId) return;

    startTransition(async () => {
      try {
        await deleteReportLink(deleteReportId);
        toast.success("Report deleted");
        setDeleteReportId(null);
        loadReports();
      } catch (error) {
        toast.error("Failed to delete report");
      }
    });
  }

  function handleDownloadCSV() {
    const headers = ["Stream", "Workspace", "Report Name", "Link", "Pages", "Sources", "Schema", "Schedule", "Frequency", "LOB"];
    const rows = reports.map((r) => [
      (r as any).stream || "",
      (r as any).workspace || "",
      r.title,
      r.url,
      (r as any).pages || "",
      (r as any).sources || "",
      (r as any).schemaName || "",
      (r as any).schedule || "",
      (r as any).frequency || "",
      (r as any).lob || "",
    ]);

    const csv = [headers, ...rows].map((row) => row.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `power-bi-reports-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  }

  const filteredReports = reports.filter(
    (r) =>
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r as any).stream?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r as any).workspace?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Power BI Reports"
          description="Access data insights and analytics dashboards"
          action={{ label: "Add Report", onClick: () => {} }}
        />
        <TableSkeleton />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Power BI Reports"
        description="Access data insights and analytics dashboards"
        action={{ label: "Add Report", onClick: () => setIsCreateOpen(true) }}
      >
        <Input
          placeholder="Search by name, workspace, or stream..."
          className="w-[300px]"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Button variant="outline" onClick={handleDownloadCSV}>
          <Download className="h-4 w-4 mr-2" />
          Download CSV
        </Button>
      </PageHeader>

      {reports.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={BarChart3}
              title="No reports yet"
              description="Add links to Power BI reports and dashboards."
              action={{
                label: "Add Report",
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
                  <TableHead>Stream</TableHead>
                  <TableHead>Workspace</TableHead>
                  <TableHead>Report Name</TableHead>
                  <TableHead>Link</TableHead>
                  <TableHead>Pages</TableHead>
                  <TableHead>Sources</TableHead>
                  <TableHead>Schema</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead>LOB</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="font-medium">
                      {(report as any).stream || "-"}
                    </TableCell>
                    <TableCell>{(report as any).workspace || "-"}</TableCell>
                    <TableCell>{report.title}</TableCell>
                    <TableCell>
                      <a
                        href={report.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    </TableCell>
                    <TableCell>{(report as any).pages || "-"}</TableCell>
                    <TableCell className="max-w-[150px] truncate">
                      {(report as any).sources || "-"}
                    </TableCell>
                    <TableCell>{(report as any).schemaName || "-"}</TableCell>
                    <TableCell>{(report as any).schedule || "-"}</TableCell>
                    <TableCell>{(report as any).frequency || "-"}</TableCell>
                    <TableCell>{(report as any).lob || "-"}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <a href={report.url} target="_blank" rel="noopener noreferrer">
                              Open Report
                            </a>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteReportId(report.id)}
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Report</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="stream">Stream</Label>
                <Input id="stream" name="stream" placeholder="e.g., Sales Analytics" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="workspace">Workspace</Label>
                <Input id="workspace" name="workspace" placeholder="e.g., Global Reports" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="title">Report Name</Label>
                <Input id="title" name="title" placeholder="Monthly Revenue Report" required />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="url">Report Link (URL)</Label>
                <Input id="url" name="url" type="url" placeholder="https://app.powerbi.com/..." required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pages">Pages</Label>
                <Input id="pages" name="pages" type="number" min="1" placeholder="5" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sources">Sources (comma-separated)</Label>
                <Input id="sources" name="sources" placeholder="Sales DB, CRM System" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="schemaName">Schema Name</Label>
                <Input id="schemaName" name="schemaName" placeholder="sales_schema" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="schedule">Schedule</Label>
                <Input id="schedule" name="schedule" placeholder="Every Monday" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="frequency">Frequency</Label>
                <Select name="frequency" defaultValue="Weekly">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Daily">Daily</SelectItem>
                    <SelectItem value="Weekly">Weekly</SelectItem>
                    <SelectItem value="Monthly">Monthly</SelectItem>
                    <SelectItem value="Quarterly">Quarterly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lob">LOB (Line of Business)</Label>
                <Input id="lob" name="lob" placeholder="e.g., Retail, Marketing" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stakeholder">Stakeholder</Label>
                <Input id="stakeholder" name="stakeholder" placeholder="Stakeholder name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="isActive">Status</Label>
                <Select name="isActive" defaultValue="true">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteReportId}
        onOpenChange={() => setDeleteReportId(null)}
        title="Delete Report"
        description="Are you sure you want to delete this report link?"
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
