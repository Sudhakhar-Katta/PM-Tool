"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getSupportTickets, createSupportTicket, deleteSupportTicket } from "@/actions/support";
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
import { LifeBuoy, MoreHorizontal, Loader2, Download } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

type Ticket = Awaited<ReturnType<typeof getSupportTickets>>[0];

export default function SupportPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteTicketId, setDeleteTicketId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadData();
  }, [filterStatus]);

  async function loadData() {
    setIsLoading(true);
    try {
      const data = await getSupportTickets(
        filterStatus !== "all" ? { status: filterStatus } : undefined
      );
      setTickets(data);
    } catch (error) {
      toast.error("Failed to load tickets");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await createSupportTicket({
          title: formData.get("title") as string,
          description: formData.get("description") as string,
          status: "OPEN",
          category: formData.get("category") as string || "OTHER",
          priority: formData.get("priority") as string || "MEDIUM",
          // Additional fields from btis
          ticketNumber: formData.get("ticketNumber") as string,
          severity: formData.get("severity") as string || null,
          application: formData.get("application") as string,
          reportedBy: formData.get("reportedBy") as string,
        });
        toast.success("Ticket created successfully");
        setIsCreateOpen(false);
        loadData();
      } catch (error) {
        toast.error("Failed to create ticket");
      }
    });
  }

  async function handleDelete() {
    if (!deleteTicketId) return;

    startTransition(async () => {
      try {
        await deleteSupportTicket(deleteTicketId);
        toast.success("Ticket deleted");
        setDeleteTicketId(null);
        loadData();
      } catch (error) {
        toast.error("Failed to delete ticket");
      }
    });
  }

  function handleDownloadCSV() {
    const headers = ["Ticket #", "Title", "Severity", "Application", "Reported By", "Category", "Priority", "Status", "Opened"];
    const rows = tickets.map((t) => [
      (t as any).ticketNumber || "",
      t.title,
      (t as any).severity || "",
      (t as any).application || "",
      (t as any).reportedBy || "",
      t.category,
      t.priority,
      t.status,
      format(new Date(t.openedAt), "yyyy-MM-dd HH:mm"),
    ]);

    const csv = [headers, ...rows].map((row) => row.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `production-support-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  }

  const filteredTickets = tickets.filter(
    (t) =>
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t as any).ticketNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t as any).application?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t as any).reportedBy?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const severityColors: Record<string, string> = {
    P1: "bg-red-100 text-red-700 border-red-200",
    P2: "bg-orange-100 text-orange-700 border-orange-200",
    P3: "bg-yellow-100 text-yellow-700 border-yellow-200",
    P4: "bg-green-100 text-green-700 border-green-200",
  };

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Production Support"
          description="Track and resolve support tickets"
          action={{ label: "New Ticket", onClick: () => {} }}
        />
        <TableSkeleton />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Production Support"
        description="Track and resolve support tickets"
        action={{ label: "New Ticket", onClick: () => setIsCreateOpen(true) }}
      >
        <Input
          placeholder="Search by title, ticket #, app, reporter..."
          className="w-[280px]"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="OPEN">Open</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="WAITING_ON_CUSTOMER">Waiting</SelectItem>
            <SelectItem value="RESOLVED">Resolved</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={handleDownloadCSV}>
          <Download className="h-4 w-4 mr-2" />
          Download CSV
        </Button>
      </PageHeader>

      {tickets.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={LifeBuoy}
              title="No support tickets"
              description="Create a new ticket to track support requests."
              action={{
                label: "New Ticket",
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
                  <TableHead>Issue Summary</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Application</TableHead>
                  <TableHead>Reported By</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Opened</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell>
                      {(ticket as any).ticketNumber ? (
                        <span className="font-mono text-sm bg-muted px-2 py-0.5 rounded">
                          {(ticket as any).ticketNumber}
                        </span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/app/support/${ticket.id}`}
                        className="font-medium hover:underline"
                      >
                        {ticket.title}
                      </Link>
                      {ticket.description && (
                        <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                          {ticket.description}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {(ticket as any).severity ? (
                        <Badge
                          variant="outline"
                          className={severityColors[(ticket as any).severity] || ""}
                        >
                          {(ticket as any).severity}
                        </Badge>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>{(ticket as any).application || "-"}</TableCell>
                    <TableCell>{(ticket as any).reportedBy || "-"}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{ticket.category.replace("_", " ")}</Badge>
                    </TableCell>
                    <TableCell>
                      <PriorityPill priority={ticket.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={ticket.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(ticket.openedAt), "MMM d, HH:mm")}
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
                            onClick={() => router.push(`/app/support/${ticket.id}`)}
                          >
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteTicketId(ticket.id)}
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
            <DialogTitle>New Support Ticket</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="ticketNumber">Ticket #</Label>
                <Input id="ticketNumber" name="ticketNumber" placeholder="1234" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="severity">Severity</Label>
                <Select name="severity">
                  <SelectTrigger>
                    <SelectValue placeholder="Select severity" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="P1">P1 - Critical</SelectItem>
                    <SelectItem value="P2">P2 - High</SelectItem>
                    <SelectItem value="P3">P3 - Medium</SelectItem>
                    <SelectItem value="P4">P4 - Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="title">Issue Summary</Label>
                <Input id="title" name="title" placeholder="Brief description of the issue" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="application">Application</Label>
                <Input id="application" name="application" placeholder="e.g., Bonds, Bonds Underwriter" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reportedBy">Reported By</Label>
                <Input id="reportedBy" name="reportedBy" placeholder="Reporter name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select name="category" defaultValue="BUG">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BUG">Bug</SelectItem>
                    <SelectItem value="FEATURE_REQUEST">Feature Request</SelectItem>
                    <SelectItem value="QUESTION">Question</SelectItem>
                    <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Select name="priority" defaultValue="MEDIUM">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="description">Issue Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Provide detailed description of the issue..."
                  rows={4}
                />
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
        open={!!deleteTicketId}
        onOpenChange={() => setDeleteTicketId(null)}
        title="Delete Ticket"
        description="Are you sure you want to delete this support ticket?"
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
