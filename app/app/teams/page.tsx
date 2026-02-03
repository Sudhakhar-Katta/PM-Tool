"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getTeams, createTeam, deleteTeam } from "@/actions/teams";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Users, MoreHorizontal, FolderKanban, Loader2, ExternalLink } from "lucide-react";
import Link from "next/link";

type Team = Awaited<ReturnType<typeof getTeams>>[0];

export default function TeamsPage() {
  const router = useRouter();
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteTeamId, setDeleteTeamId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadTeams();
  }, []);

  async function loadTeams() {
    setIsLoading(true);
    try {
      const data = await getTeams();
      setTeams(data);
    } catch (error) {
      toast.error("Failed to load teams");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await createTeam({
          name: formData.get("name") as string,
          purpose: formData.get("purpose") as string,
          ownerEmail: formData.get("ownerEmail") as string,
          ownerPhone: formData.get("ownerPhone") as string,
          trelloLink: formData.get("trelloLink") as string,
          tfsLink: formData.get("tfsLink") as string,
        });
        toast.success("Team created successfully");
        setIsCreateOpen(false);
        loadTeams();
      } catch (error) {
        toast.error("Failed to create team");
      }
    });
  }

  async function handleDelete() {
    if (!deleteTeamId) return;

    startTransition(async () => {
      try {
        await deleteTeam(deleteTeamId);
        toast.success("Team deleted successfully");
        setDeleteTeamId(null);
        loadTeams();
      } catch (error) {
        toast.error("Failed to delete team");
      }
    });
  }

  const filteredTeams = teams.filter(
    (team) =>
      team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.owner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.purpose?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Teams"
          description="Manage your organization's teams"
          action={{ label: "Add Team", onClick: () => {} }}
        />
        <TableSkeleton />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Teams"
        description="Manage your organization's teams"
        action={{ label: "Add Team", onClick: () => setIsCreateOpen(true) }}
      >
        <Input
          placeholder="Search by team, owner, email, or description..."
          className="w-[300px]"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </PageHeader>

      {teams.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={Users}
              title="No teams yet"
              description="Create your first team to start organizing your employees and projects."
              action={{
                label: "Create Team",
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
                  <TableHead>Team</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Owner Email</TableHead>
                  <TableHead>Owner Phone</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Trello</TableHead>
                  <TableHead>TFS</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTeams.map((team) => (
                  <TableRow key={team.id}>
                    <TableCell>
                      <Link
                        href={`/app/teams/${team.id}`}
                        className="font-medium hover:underline"
                      >
                        {team.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {team._count.employees} employees, {team._count.projects} projects
                      </div>
                    </TableCell>
                    <TableCell>{team.owner.name}</TableCell>
                    <TableCell>
                      {(team as any).ownerEmail ? (
                        <a
                          href={`mailto:${(team as any).ownerEmail}`}
                          className="text-primary hover:underline"
                        >
                          {(team as any).ownerEmail}
                        </a>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>{(team as any).ownerPhone || "-"}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {team.purpose || "-"}
                    </TableCell>
                    <TableCell>
                      {(team as any).trelloLink ? (
                        <a
                          href={(team as any).trelloLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {(team as any).tfsLink ? (
                        <a
                          href={(team as any).tfsLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        "-"
                      )}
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
                            onClick={() => router.push(`/app/teams/${team.id}`)}
                          >
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteTeamId(team.id)}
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
            <DialogTitle>Add New Team</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Team Name</Label>
                <Input id="name" name="name" placeholder="Engineering" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ownerEmail">Owner Email</Label>
                <Input id="ownerEmail" name="ownerEmail" type="email" placeholder="owner@company.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ownerPhone">Owner Phone</Label>
                <Input id="ownerPhone" name="ownerPhone" placeholder="+1-555-000-0000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trelloLink">Trello Board Link</Label>
                <Input id="trelloLink" name="trelloLink" type="url" placeholder="https://trello.com/b/..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tfsLink">TFS Link</Label>
                <Input id="tfsLink" name="tfsLink" type="url" placeholder="https://dev.azure.com/..." />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="purpose">Description</Label>
                <Textarea
                  id="purpose"
                  name="purpose"
                  placeholder="Team purpose and responsibilities"
                />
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
        open={!!deleteTeamId}
        onOpenChange={() => setDeleteTeamId(null)}
        title="Delete Team"
        description="Are you sure you want to delete this team? This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
