"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getEmployees, createEmployee, deleteEmployee } from "@/actions/employees";
import { getTeams } from "@/actions/teams";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Users, MoreHorizontal, Loader2 } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

type Employee = Awaited<ReturnType<typeof getEmployees>>[0];
type Team = Awaited<ReturnType<typeof getTeams>>[0];

export default function EmployeesPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteEmployeeId, setDeleteEmployeeId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const [employeesData, teamsData] = await Promise.all([
        getEmployees(),
        getTeams(),
      ]);
      setEmployees(employeesData);
      setTeams(teamsData);
    } catch (error) {
      toast.error("Failed to load employees");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await createEmployee({
          name: formData.get("name") as string,
          email: formData.get("email") as string,
          title: formData.get("title") as string,
          teamId: formData.get("teamId") as string,
          startDate: new Date(formData.get("startDate") as string),
          status: formData.get("status") as "ACTIVE" | "ON_LEAVE" | "INACTIVE",
          capacityHoursPerWeek: parseInt(formData.get("capacityHoursPerWeek") as string) || 40,
          city: formData.get("city") as string,
          state: formData.get("state") as string,
          country: formData.get("country") as string,
          personalEmail: formData.get("personalEmail") as string,
          phone: formData.get("phone") as string,
          vendor: formData.get("vendor") as string,
          employeeType: formData.get("employeeType") as string,
          softwareSkills: formData.get("softwareSkills") as string,
        });
        toast.success("Employee added successfully");
        setIsCreateOpen(false);
        loadData();
      } catch (error) {
        toast.error("Failed to add employee");
      }
    });
  }

  async function handleDelete() {
    if (!deleteEmployeeId) return;

    startTransition(async () => {
      try {
        await deleteEmployee(deleteEmployeeId);
        toast.success("Employee removed successfully");
        setDeleteEmployeeId(null);
        loadData();
      } catch (error) {
        toast.error("Failed to remove employee");
      }
    });
  }

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.team.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Employees"
          description="Manage your organization's team members"
          action={{ label: "Add Employee", onClick: () => {} }}
        />
        <TableSkeleton />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Employees"
        description="Manage your organization's team members"
        action={{ label: "Add Employee", onClick: () => setIsCreateOpen(true) }}
      >
        <Input
          placeholder="Search by name, email, title, or team..."
          className="w-[300px]"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </PageHeader>

      {employees.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={Users}
              title="No employees yet"
              description="Add your first team member to get started."
              action={{
                label: "Add Employee",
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
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Skills</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.map((emp) => (
                  <TableRow key={emp.id}>
                    <TableCell>
                      <Link
                        href={`/app/employees/${emp.id}`}
                        className="font-medium hover:underline"
                      >
                        {emp.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <a
                        href={`mailto:${emp.email}`}
                        className="text-primary hover:underline"
                      >
                        {emp.email}
                      </a>
                    </TableCell>
                    <TableCell>{emp.title}</TableCell>
                    <TableCell>
                      <Link
                        href={`/app/teams/${emp.team.id}`}
                        className="text-primary hover:underline"
                      >
                        {emp.team.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {(emp as any).city || (emp as any).state ? (
                        <span>
                          {[(emp as any).city, (emp as any).state].filter(Boolean).join(", ")}
                        </span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>{(emp as any).phone || "-"}</TableCell>
                    <TableCell>
                      <StatusBadge status={emp.status} />
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      <div className="flex flex-wrap gap-1">
                        {(() => {
                          const skillsStr = (emp as any).softwareSkills || "";
                          const skills = skillsStr ? skillsStr.split(",").map((s: string) => s.trim()).filter(Boolean) : [];
                          return (
                            <>
                              {skills.slice(0, 3).map((skill: string) => (
                                <Badge key={skill} variant="secondary" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                              {skills.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{skills.length - 3}
                                </Badge>
                              )}
                            </>
                          );
                        })()}
                      </div>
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
                            onClick={() => router.push(`/app/employees/${emp.id}`)}
                          >
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteEmployeeId(emp.id)}
                          >
                            Remove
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
            <DialogTitle>Add Employee</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" name="name" placeholder="John Doe" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Work Email</Label>
                <Input id="email" name="email" type="email" placeholder="john@company.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" placeholder="Software Engineer" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="teamId">Team</Label>
                <Select name="teamId" required>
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
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  name="startDate"
                  type="date"
                  defaultValue={format(new Date(), "yyyy-MM-dd")}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select name="status" defaultValue="ACTIVE">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="ON_LEAVE">On Leave</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Additional fields from btis */}
              <div className="col-span-2">
                <div className="border-t pt-4 mt-2">
                  <h4 className="font-medium mb-3">Contact Information</h4>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" placeholder="+1-555-000-0000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="personalEmail">Personal Email</Label>
                <Input id="personalEmail" name="personalEmail" type="email" placeholder="john.personal@email.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" name="city" placeholder="Austin" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input id="state" name="state" placeholder="TX" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input id="country" name="country" placeholder="USA" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacityHoursPerWeek">Capacity (hrs/week)</Label>
                <Input id="capacityHoursPerWeek" name="capacityHoursPerWeek" type="number" defaultValue="40" />
              </div>

              <div className="col-span-2">
                <div className="border-t pt-4 mt-2">
                  <h4 className="font-medium mb-3">Employment Details</h4>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="employeeType">Type</Label>
                <Select name="employeeType" defaultValue="FTE">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FTE">Full-Time Employee</SelectItem>
                    <SelectItem value="Contractor">Contractor</SelectItem>
                    <SelectItem value="Part-Time">Part-Time</SelectItem>
                    <SelectItem value="Intern">Intern</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="vendor">Vendor (if contractor)</Label>
                <Input id="vendor" name="vendor" placeholder="Vendor company name" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="softwareSkills">Software Skills (comma-separated)</Label>
                <Input id="softwareSkills" name="softwareSkills" placeholder="JavaScript, Python, AWS, Docker" />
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
        open={!!deleteEmployeeId}
        onOpenChange={() => setDeleteEmployeeId(null)}
        title="Remove Employee"
        description="Are you sure you want to remove this employee? This action cannot be undone."
        confirmLabel="Remove"
        variant="destructive"
        isLoading={isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
