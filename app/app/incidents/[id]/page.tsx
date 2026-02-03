"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { getIncident, updateIncident } from "@/actions/incidents";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityPill } from "@/components/shared/priority-pill";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Clock, Server, AlertTriangle, Loader2 } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

type Incident = Awaited<ReturnType<typeof getIncident>>;

export default function IncidentDetailPage() {
  const params = useParams();
  const [incident, setIncident] = useState<Incident>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    loadIncident();
  }, [params.id]);

  async function loadIncident() {
    setIsLoading(true);
    try {
      const data = await getIncident(params.id as string);
      setIncident(data);
    } catch (error) {
      toast.error("Failed to load incident");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStatusChange(status: string) {
    startTransition(async () => {
      try {
        const updateData: any = { status };
        if (status === "RESOLVED" && !incident?.endedAt) {
          updateData.endedAt = new Date();
        }
        await updateIncident(params.id as string, updateData);
        toast.success("Status updated");
        loadIncident();
      } catch (error) {
        toast.error("Failed to update status");
      }
    });
  }

  async function handleUpdateField(field: string, value: string) {
    startTransition(async () => {
      try {
        await updateIncident(params.id as string, { [field]: value });
        toast.success("Updated successfully");
        loadIncident();
      } catch (error) {
        toast.error("Failed to update");
      }
    });
  }

  if (isLoading || !incident) {
    return <div className="animate-pulse">Loading...</div>;
  }

  const duration = incident.endedAt
    ? Math.round(
        (new Date(incident.endedAt).getTime() - new Date(incident.startedAt).getTime()) /
          (1000 * 60)
      )
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/app/incidents">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{incident.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <PriorityPill priority={incident.severity} />
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">{incident.system}</span>
            </div>
          </div>
        </div>
        <Select value={incident.status} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="INVESTIGATING">Investigating</SelectItem>
            <SelectItem value="IDENTIFIED">Identified</SelectItem>
            <SelectItem value="MONITORING">Monitoring</SelectItem>
            <SelectItem value="RESOLVED">Resolved</SelectItem>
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
            <StatusBadge status={incident.status} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Severity</CardTitle>
          </CardHeader>
          <CardContent>
            <PriorityPill priority={incident.severity} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Started</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            {formatDateTime(incident.startedAt)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Duration</CardTitle>
          </CardHeader>
          <CardContent>
            {duration !== null ? `${duration} minutes` : "Ongoing"}
          </CardContent>
        </Card>
      </div>

      {/* Details */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Impact</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              defaultValue={incident.impact || ""}
              placeholder="Describe the impact..."
              onBlur={(e) => {
                if (e.target.value !== incident.impact) {
                  handleUpdateField("impact", e.target.value);
                }
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Root Cause</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              defaultValue={incident.rootCause || ""}
              placeholder="Describe the root cause..."
              onBlur={(e) => {
                if (e.target.value !== incident.rootCause) {
                  handleUpdateField("rootCause", e.target.value);
                }
              }}
            />
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Resolution</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              defaultValue={incident.resolution || ""}
              placeholder="Describe how the incident was resolved..."
              onBlur={(e) => {
                if (e.target.value !== incident.resolution) {
                  handleUpdateField("resolution", e.target.value);
                }
              }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
