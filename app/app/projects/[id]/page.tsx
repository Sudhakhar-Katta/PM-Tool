"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { getProject, addProjectUpdate, updateProject } from "@/actions/projects";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityPill } from "@/components/shared/priority-pill";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Calendar, Clock, Loader2, User } from "lucide-react";
import { formatDate, formatRelative, getInitials } from "@/lib/utils";

type Project = Awaited<ReturnType<typeof getProject>>;

export default function ProjectDetailPage() {
  const params = useParams();
  const [project, setProject] = useState<Project>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [newUpdate, setNewUpdate] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    loadProject();
  }, [params.id]);

  async function loadProject() {
    setIsLoading(true);
    try {
      const data = await getProject(params.id as string);
      setProject(data);
    } catch (error) {
      toast.error("Failed to load project");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStatusChange(status: string) {
    startTransition(async () => {
      try {
        await updateProject(params.id as string, { status: status as any });
        toast.success("Status updated");
        loadProject();
      } catch (error) {
        toast.error("Failed to update status");
      }
    });
  }

  async function handleAddUpdate() {
    if (!newUpdate.trim()) return;

    startTransition(async () => {
      try {
        await addProjectUpdate({
          projectId: params.id as string,
          text: newUpdate,
        });
        toast.success("Update added");
        setNewUpdate("");
        loadProject();
      } catch (error) {
        toast.error("Failed to add update");
      }
    });
  }

  if (isLoading || !project) {
    return <div className="animate-pulse">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/app/projects">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <p className="text-muted-foreground">{project.team.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select value={project.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PLANNING">Planning</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="ON_HOLD">On Hold</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <StatusBadge status={project.status} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <PriorityPill priority={project.priority} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Deadline</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            {project.deadline ? formatDate(project.deadline) : "Not set"}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Owner</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            {project.owner?.name || "Unassigned"}
          </CardContent>
        </Card>
      </div>

      {/* Description */}
      {project.description && (
        <Card>
          <CardHeader>
            <CardTitle>Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground whitespace-pre-wrap">{project.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="updates">
        <TabsList>
          <TabsTrigger value="updates">Updates ({project.updates.length})</TabsTrigger>
          <TabsTrigger value="timesheets">Timesheets</TabsTrigger>
        </TabsList>

        <TabsContent value="updates" className="mt-4 space-y-4">
          {/* Add Update */}
          <Card>
            <CardHeader>
              <CardTitle>Add Update</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="What's the latest on this project?"
                value={newUpdate}
                onChange={(e) => setNewUpdate(e.target.value)}
                rows={3}
              />
              <Button onClick={handleAddUpdate} disabled={isPending || !newUpdate.trim()}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Post Update
              </Button>
            </CardContent>
          </Card>

          {/* Updates List */}
          {project.updates.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                No updates yet. Be the first to add one!
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {project.updates.map((update) => (
                <Card key={update.id}>
                  <CardContent className="pt-4">
                    <div className="flex gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">
                          {getInitials(update.author.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{update.author.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatRelative(update.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm whitespace-pre-wrap">{update.text}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="timesheets" className="mt-4">
          <Card>
            <CardContent className="pt-4">
              {project.timesheetEntries.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground">
                  No timesheet entries for this project yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {project.timesheetEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-3 rounded border"
                    >
                      <div>
                        <p className="font-medium text-sm">{entry.employee.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(entry.date)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{entry.hours}h</p>
                        {entry.notes && (
                          <p className="text-xs text-muted-foreground">{entry.notes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
