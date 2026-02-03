"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { getSupportTicket, updateSupportTicket } from "@/actions/support";
import { getEmployees } from "@/actions/employees";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityPill } from "@/components/shared/priority-pill";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Clock, Tag, User } from "lucide-react";
import { formatDateTime, formatRelative } from "@/lib/utils";

type Ticket = Awaited<ReturnType<typeof getSupportTicket>>;
type Employee = Awaited<ReturnType<typeof getEmployees>>[0];

export default function SupportDetailPage() {
  const params = useParams();
  const [ticket, setTicket] = useState<Ticket>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    loadData();
  }, [params.id]);

  async function loadData() {
    setIsLoading(true);
    try {
      const [ticketData, employeesData] = await Promise.all([
        getSupportTicket(params.id as string),
        getEmployees(),
      ]);
      setTicket(ticketData);
      setEmployees(employeesData);
    } catch (error) {
      toast.error("Failed to load ticket");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUpdate(field: string, value: any) {
    startTransition(async () => {
      try {
        await updateSupportTicket(params.id as string, { [field]: value });
        toast.success("Updated successfully");
        loadData();
      } catch (error) {
        toast.error("Failed to update");
      }
    });
  }

  if (isLoading || !ticket) {
    return <div className="animate-pulse">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/app/support">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{ticket.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline">{ticket.category.replace("_", " ")}</Badge>
              <PriorityPill priority={ticket.priority} />
            </div>
          </div>
        </div>
        <Select value={ticket.status} onValueChange={(v) => handleUpdate("status", v)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="OPEN">Open</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="WAITING_ON_CUSTOMER">Waiting on Customer</SelectItem>
            <SelectItem value="RESOLVED">Resolved</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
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
            <StatusBadge status={ticket.status} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={ticket.priority} onValueChange={(v) => handleUpdate("priority", v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LOW">Low</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="URGENT">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Opened</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            {formatRelative(ticket.openedAt)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Assigned To</CardTitle>
          </CardHeader>
          <CardContent>
            <Select
              value={ticket.assignedToEmployeeId || "unassigned"}
              onValueChange={(v) => handleUpdate("assignedToEmployeeId", v === "unassigned" ? null : v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {employees.map((emp) => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>

      {/* Description */}
      <Card>
        <CardHeader>
          <CardTitle>Description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground whitespace-pre-wrap">
            {ticket.description || "No description provided."}
          </p>
        </CardContent>
      </Card>

      {/* AI Suggestions */}
      {(ticket.aiSuggestedCategory || ticket.aiResponseDraft) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-purple-500" />
              AI Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {ticket.aiSuggestedCategory && (
              <div>
                <p className="text-sm font-medium">Suggested Category</p>
                <Badge variant="outline">{ticket.aiSuggestedCategory}</Badge>
              </div>
            )}
            {ticket.aiResponseDraft && (
              <div>
                <p className="text-sm font-medium mb-2">Suggested Response</p>
                <div className="p-3 bg-muted rounded-md text-sm">
                  {ticket.aiResponseDraft}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
