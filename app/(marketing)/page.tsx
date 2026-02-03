import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Zap,
  BarChart3,
  Users,
  FolderKanban,
  AlertTriangle,
  Target,
  Sparkles,
  ArrowRight,
  Check,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">OpsCopilot</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/auth/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/auth/login">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-32">
        <div className="container mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            AI-Powered Operations Management
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 max-w-4xl mx-auto">
            Run Your Operations with{" "}
            <span className="text-primary">AI-Powered Insights</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            OpsCopilot helps teams manage projects, track incidents, handle support tickets,
            and achieve goals—all with AI that surfaces risks and opportunities.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/auth/login">
              <Button size="lg" className="gap-2">
                Start Free Trial
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="#features">
              <Button size="lg" variant="outline">
                See Features
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Everything You Need to Operate</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A complete suite of tools for modern operations teams, enhanced with AI.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: FolderKanban,
                title: "Project Management",
                description:
                  "Track projects with AI-powered risk scores, deadline monitoring, and progress insights.",
              },
              {
                icon: AlertTriangle,
                title: "Incident Tracking",
                description:
                  "Log and analyze incidents with automatic pattern detection and MTTR tracking.",
              },
              {
                icon: Users,
                title: "Team Management",
                description:
                  "Organize teams, track capacity, and manage employee workloads effectively.",
              },
              {
                icon: Target,
                title: "Goal Setting",
                description:
                  "Set monthly goals and get AI insights on progress and risk factors.",
              },
              {
                icon: BarChart3,
                title: "Reports & Analytics",
                description:
                  "Connect Power BI reports and get unified visibility across all operations.",
              },
              {
                icon: Sparkles,
                title: "AI Insights",
                description:
                  "Get proactive recommendations, risk alerts, and summaries powered by AI.",
              },
            ].map((feature, i) => (
              <div
                key={i}
                className="p-6 rounded-xl border bg-card hover:shadow-lg transition-shadow"
              >
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Section */}
      <section className="py-20 bg-slate-900 text-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-sm mb-6">
                <Sparkles className="h-4 w-4" />
                Powered by AI
              </div>
              <h2 className="text-3xl font-bold mb-6">
                AI That Actually Helps You Work
              </h2>
              <p className="text-slate-300 mb-8">
                Our AI doesn't just generate reports—it actively monitors your operations
                and surfaces actionable insights before problems escalate.
              </p>
              <ul className="space-y-4">
                {[
                  "Project risk scoring with explanations",
                  "Incident pattern detection and recommendations",
                  "Support ticket triage and response suggestions",
                  "Goal alignment tracking across projects",
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                      <Check className="h-3 w-3 text-white" />
                    </div>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-5 w-5 text-purple-400" />
                <span className="font-medium">AI Insight</span>
              </div>
              <div className="space-y-4 text-sm">
                <div className="p-3 rounded-lg bg-slate-700/50">
                  <p className="text-slate-300">
                    <span className="text-orange-400 font-medium">Risk Alert:</span> Project "API Migration"
                    has a risk score of 78. No updates in 12 days and deadline is in 5 days.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-700/50">
                  <p className="text-slate-300">
                    <span className="text-blue-400 font-medium">Pattern Detected:</span> 3 SEV2 incidents
                    this week involving the auth service. Consider a stability review.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-700/50">
                  <p className="text-slate-300">
                    <span className="text-green-400 font-medium">Goal Update:</span> "Reduce MTTR by 20%"
                    is on track. Current MTTR is 2.1h vs 2.8h last month.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Operations?</h2>
          <p className="text-muted-foreground max-w-xl mx-auto mb-8">
            Join teams using OpsCopilot to run more efficient, proactive operations.
          </p>
          <Link href="/auth/login">
            <Button size="lg" className="gap-2">
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded bg-primary flex items-center justify-center">
                <Zap className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">OpsCopilot</span>
            </div>
            <p className="text-sm text-muted-foreground">
              &copy; 2026 OpsCopilot. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
