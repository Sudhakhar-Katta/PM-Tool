"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Database,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderKanban,
  AlertTriangle,
  TicketCheck,
  Target,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

type IngestResult = {
  success: boolean;
  message?: string;
  results?: Record<string, { total: number; ingested: number }>;
  stats?: {
    totalChunks: number;
    bySourceType: Record<string, number>;
    lastUpdated: string | null;
  };
};

const SOURCE_TYPES = [
  { id: "project", label: "Projects", icon: FolderKanban, color: "blue" },
  { id: "incident", label: "Incidents", icon: AlertTriangle, color: "red" },
  { id: "support", label: "Support Tickets", icon: TicketCheck, color: "orange" },
  { id: "goal", label: "Goals", icon: Target, color: "green" },
  { id: "team", label: "Teams", icon: Users, color: "purple" },
];

export default function IngestPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState<IngestResult["stats"] | null>(null);
  const [lastResult, setLastResult] = useState<IngestResult | null>(null);

  const fetchStats = async () => {
    try {
      const response = await fetch("/api/ai/ingest", { method: "GET" });
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const handleIngestAll = async () => {
    setIsLoading(true);
    setLastResult(null);

    try {
      const response = await fetch("/api/ai/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ingest_all" }),
      });

      const data = await response.json();

      if (data.success) {
        setLastResult(data);
        toast.success(data.message);
        await fetchStats();
      } else {
        toast.error(data.error || "Ingestion failed");
        setLastResult({ success: false, message: data.error });
      }
    } catch (error: any) {
      toast.error("Failed to connect to ingestion API");
      setLastResult({ success: false, message: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = async () => {
    if (!confirm("Are you sure you want to clear all knowledge chunks? You'll need to re-ingest your data.")) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/ai/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear" }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
        setStats(null);
        setLastResult(null);
      } else {
        toast.error(data.error || "Clear failed");
      }
    } catch (error) {
      toast.error("Failed to clear knowledge base");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch stats on mount
  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Knowledge Base</h1>
        <p className="text-muted-foreground">
          Ingest your operational data to enable AI-powered search and answers
        </p>
      </div>

      {/* Stats Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Knowledge Base Status
              </CardTitle>
              <CardDescription>
                Current state of indexed data chunks
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={fetchStats}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {stats ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="text-3xl font-bold">{stats.totalChunks}</div>
                <div className="text-muted-foreground">total chunks indexed</div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {SOURCE_TYPES.map((type) => {
                  const count = stats.bySourceType[type.id] || 0;
                  const Icon = type.icon;
                  return (
                    <div
                      key={type.id}
                      className="p-3 rounded-lg border bg-muted/50 flex items-center gap-2"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{count}</div>
                        <div className="text-xs text-muted-foreground">{type.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {stats.lastUpdated && (
                <p className="text-sm text-muted-foreground">
                  Last updated: {new Date(stats.lastUpdated).toLocaleString()}
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Database className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No data indexed yet</p>
              <p className="text-sm">Click "Index All Data" to get started</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Indexing Actions</CardTitle>
          <CardDescription>
            Index your data to make it searchable by the AI Assistant
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Button onClick={handleIngestAll} disabled={isLoading} size="lg">
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Indexing...
                </>
              ) : (
                <>
                  <Database className="h-4 w-4 mr-2" />
                  Index All Data
                </>
              )}
            </Button>
            <Button variant="outline" onClick={handleClear} disabled={isLoading}>
              Clear All
            </Button>
          </div>

          {isLoading && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Generating embeddings for all entities... This may take a few minutes.
              </p>
              <Progress value={33} className="h-2" />
            </div>
          )}

          {lastResult && (
            <div
              className={`p-4 rounded-lg border ${
                lastResult.success
                  ? "bg-green-50 border-green-200"
                  : "bg-red-50 border-red-200"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                {lastResult.success ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600" />
                )}
                <span className="font-medium">
                  {lastResult.success ? "Indexing Complete" : "Indexing Failed"}
                </span>
              </div>
              {lastResult.message && (
                <p className="text-sm">{lastResult.message}</p>
              )}
              {lastResult.results && (
                <div className="mt-2 grid grid-cols-2 md:grid-cols-5 gap-2">
                  {Object.entries(lastResult.results).map(([type, result]) => (
                    <Badge key={type} variant="secondary">
                      {type}: {result.ingested} chunks
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Next Steps */}
      <Card>
        <CardHeader>
          <CardTitle>Next Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>Click "Index All Data" above to process your projects, incidents, tickets, and goals</li>
            <li>Wait for the indexing to complete (this generates embeddings for each item)</li>
            <li>
              Go to the{" "}
              <Link href="/app/ai-assistant" className="text-primary underline">
                AI Assistant
              </Link>{" "}
              and ask questions about your data
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
