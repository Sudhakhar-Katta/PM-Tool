"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  UserCircle,
  FolderKanban,
  AlertTriangle,
  TicketCheck,
  Target,
  Clock,
  BarChart3,
  Sparkles,
  Settings,
  Zap,
  MessageSquarePlus,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const navigation = [
  {
    title: "Overview",
    items: [
      { name: "Dashboard", href: "/app/dashboard", icon: LayoutDashboard },
      { name: "AI Assistant", href: "/app/ai-assistant", icon: MessageSquarePlus },
      { name: "Knowledge Base", href: "/app/ai-assistant/ingest", icon: Zap },
      { name: "AI Insights", href: "/app/insights", icon: Sparkles },
    ],
  },
  {
    title: "Management",
    items: [
      { name: "Teams", href: "/app/teams", icon: Users },
      { name: "Employees", href: "/app/employees", icon: UserCircle },
      { name: "Projects", href: "/app/projects", icon: FolderKanban },
    ],
  },
  {
    title: "Operations",
    items: [
      { name: "Incidents", href: "/app/incidents", icon: AlertTriangle },
      { name: "Support Tickets", href: "/app/support", icon: TicketCheck },
    ],
  },
  {
    title: "Planning",
    items: [
      { name: "Monthly Goals", href: "/app/goals", icon: Target },
      { name: "Timesheets", href: "/app/timesheets", icon: Clock },
      { name: "Reports", href: "/app/reports", icon: BarChart3 },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
          <Zap className="h-5 w-5 text-primary-foreground" />
        </div>
        <span className="text-xl font-bold">OpsCopilot</span>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-4">
        <nav className="space-y-6 px-3">
          {navigation.map((section) => (
            <div key={section.title}>
              <h3 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {section.title}
              </h3>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <item.icon className="h-4 w-4" />
                        {item.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </ScrollArea>

      {/* Settings */}
      <div className="border-t p-3">
        <Link
          href="/app/settings"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>
      </div>
    </div>
  );
}
