"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  getTimesheetEntries,
  getTimesheetSummary,
  createTimesheetEntry,
  deleteTimesheetEntry,
} from "@/actions/timesheets";
import { getEmployees } from "@/actions/employees";
import { getProjects } from "@/actions/projects";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Plus,
  Calendar as CalendarIcon,
} from "lucide-react";
import {
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
  format,
  eachDayOfInterval,
  isSameDay,
  isToday,
} from "date-fns";

type Entry = Awaited<ReturnType<typeof getTimesheetEntries>>[0];
type Employee = Awaited<ReturnType<typeof getEmployees>>[0];
type Project = Awaited<ReturnType<typeof getProjects>>[0];

interface WeeklyEntry {
  projectId: string;
  projectName: string;
  entries: { [date: string]: { id: string; hours: number } };
}

export default function TimesheetsPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [selectedEmployee, setSelectedEmployee] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"week" | "day" | "calendar">("week");

  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

  useEffect(() => {
    loadData();
  }, [currentWeek, selectedEmployee]);

  async function loadData() {
    setIsLoading(true);
    try {
      const [entriesData, employeesData, projectsData, summaryData] = await Promise.all([
        getTimesheetEntries({
          startDate: weekStart,
          endDate: weekEnd,
          ...(selectedEmployee && selectedEmployee !== "ALL" && { employeeId: selectedEmployee }),
        }),
        getEmployees(),
        getProjects(),
        getTimesheetSummary(currentWeek),
      ]);
      setEntries(entriesData);
      setEmployees(employeesData);
      setProjects(projectsData);
      setSummary(summaryData);
    } catch (error) {
      toast.error("Failed to load timesheets");
    } finally {
      setIsLoading(false);
    }
  }

  // Group entries by project for the weekly view
  const weeklyData: WeeklyEntry[] = projects
    .filter((p) => entries.some((e) => e.projectId === p.id))
    .map((project) => {
      const projectEntries = entries.filter((e) => e.projectId === project.id);
      const entriesByDate: { [date: string]: { id: string; hours: number } } = {};
      projectEntries.forEach((entry) => {
        const dateKey = format(new Date(entry.date), "yyyy-MM-dd");
        entriesByDate[dateKey] = { id: entry.id, hours: entry.hours };
      });
      return {
        projectId: project.id,
        projectName: project.name,
        entries: entriesByDate,
      };
    });

  // Calculate daily totals
  const dailyTotals: { [date: string]: number } = {};
  weekDays.forEach((day) => {
    const dateKey = format(day, "yyyy-MM-dd");
    dailyTotals[dateKey] = entries
      .filter((e) => format(new Date(e.date), "yyyy-MM-dd") === dateKey)
      .reduce((sum, e) => sum + e.hours, 0);
  });

  const weekTotal = Object.values(dailyTotals).reduce((sum, h) => sum + h, 0);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await createTimesheetEntry({
          employeeId: formData.get("employeeId") as string,
          projectId: formData.get("projectId") as string,
          date: new Date(formData.get("date") as string),
          hours: parseFloat(formData.get("hours") as string),
          notes: formData.get("notes") as string,
        });
        toast.success("Time logged successfully");
        setIsCreateOpen(false);
        loadData();
      } catch (error) {
        toast.error("Failed to log time");
      }
    });
  }

  async function handleQuickEntry(projectId: string, date: Date, hours: number) {
    if (!selectedEmployee || selectedEmployee === "ALL") {
      toast.error("Please select an employee first");
      return;
    }

    startTransition(async () => {
      try {
        await createTimesheetEntry({
          employeeId: selectedEmployee,
          projectId,
          date,
          hours,
        });
        toast.success("Time logged");
        loadData();
      } catch (error) {
        toast.error("Failed to log time");
      }
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timesheet Portal"
        description="Track and manage employees' working hours"
        action={{ label: "Log Time", onClick: () => setIsCreateOpen(true) }}
      >
        <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Employees" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Employees</SelectItem>
            {employees.map((emp) => (
              <SelectItem key={emp.id} value={emp.id}>
                {emp.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      {/* Summary Cards */}
      {summary && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{weekTotal.toFixed(1)}h</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{summary.monthlyHours?.toFixed(1) || 0}h</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Projects Tracked</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{weeklyData.length}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Week Navigation */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => setCurrentWeek(subWeeks(currentWeek, 1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2 px-3 py-1.5 border rounded-md">
                <CalendarIcon className="h-4 w-4" />
                <span className="font-medium">This week</span>
              </div>
              <Button variant="outline" size="icon" onClick={() => setCurrentWeek(addWeeks(currentWeek, 1))}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex gap-1">
              <Button
                variant={viewMode === "day" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("day")}
              >
                Day
              </Button>
              <Button
                variant={viewMode === "week" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("week")}
              >
                Week
              </Button>
              <Button
                variant={viewMode === "calendar" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("calendar")}
              >
                Calendar
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Weekly Grid View */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-2 font-medium text-sm min-w-[200px]">
                    Task / Project
                  </th>
                  {weekDays.map((day) => (
                    <th
                      key={day.toISOString()}
                      className={`text-center py-3 px-2 font-medium text-sm min-w-[80px] ${
                        isToday(day) ? "bg-primary/10 rounded-t-md" : ""
                      }`}
                    >
                      <div>{format(day, "EEE")}</div>
                      <div className="text-xs text-muted-foreground">
                        {format(day, "d MMM")}
                      </div>
                    </th>
                  ))}
                  <th className="text-center py-3 px-2 font-medium text-sm min-w-[60px]">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {weeklyData.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <Clock className="h-8 w-8" />
                        <p>No time logged this week</p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsCreateOpen(true)}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Log Time
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <>
                    {weeklyData.map((row) => {
                      const rowTotal = Object.values(row.entries).reduce(
                        (sum, e) => sum + e.hours,
                        0
                      );
                      return (
                        <tr key={row.projectId} className="border-b">
                          <td className="py-3 px-2">
                            <div className="font-medium text-sm">{row.projectName}</div>
                          </td>
                          {weekDays.map((day) => {
                            const dateKey = format(day, "yyyy-MM-dd");
                            const entry = row.entries[dateKey];
                            return (
                              <td
                                key={day.toISOString()}
                                className={`text-center py-3 px-2 ${
                                  isToday(day) ? "bg-primary/5" : ""
                                }`}
                              >
                                <Input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  max="24"
                                  className="w-16 h-8 text-center mx-auto"
                                  defaultValue={entry?.hours || ""}
                                  placeholder=""
                                  onBlur={(e) => {
                                    const value = parseFloat(e.target.value);
                                    if (value > 0 && !entry) {
                                      handleQuickEntry(row.projectId, day, value);
                                    }
                                  }}
                                />
                              </td>
                            );
                          })}
                          <td className="text-center py-3 px-2 font-medium">
                            {rowTotal.toFixed(1)}
                          </td>
                        </tr>
                      );
                    })}
                    {/* Add new project row */}
                    <tr className="border-b">
                      <td className="py-3 px-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-primary"
                          onClick={() => setIsCreateOpen(true)}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Select project and task
                        </Button>
                      </td>
                      {weekDays.map((day) => (
                        <td key={day.toISOString()} className="py-3 px-2">
                          <Input
                            type="number"
                            className="w-16 h-8 text-center mx-auto opacity-50"
                            disabled
                          />
                        </td>
                      ))}
                      <td className="text-center py-3 px-2">0:00</td>
                    </tr>
                  </>
                )}
                {/* Totals Row */}
                <tr className="bg-muted/50 font-medium">
                  <td className="py-3 px-2">Total</td>
                  {weekDays.map((day) => {
                    const dateKey = format(day, "yyyy-MM-dd");
                    return (
                      <td key={day.toISOString()} className="text-center py-3 px-2">
                        {dailyTotals[dateKey]?.toFixed(1) || "0.0"}
                      </td>
                    );
                  })}
                  <td className="text-center py-3 px-2">{weekTotal.toFixed(1)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Time</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="employeeId">Employee</Label>
                <Select name="employeeId" defaultValue={selectedEmployee} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="projectId">Project</Label>
                <Select name="projectId" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((proj) => (
                      <SelectItem key={proj.id} value={proj.id}>
                        {proj.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    name="date"
                    type="date"
                    defaultValue={format(new Date(), "yyyy-MM-dd")}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hours">Hours</Label>
                  <Input
                    id="hours"
                    name="hours"
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    placeholder="8"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <Input id="notes" name="notes" placeholder="What did you work on?" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
