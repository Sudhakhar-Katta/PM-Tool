"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Bot,
  Send,
  Loader2,
  Sparkles,
  FileText,
  AlertCircle,
  CheckCircle2,
  Info,
  ExternalLink,
  MessageSquare,
  Lightbulb,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

type Citation = {
  id: string;
  title: string;
  sourceType: string;
  sourceId: string;
  url: string;
  similarity: number;
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  bullets?: string[];
  citations?: Citation[];
  confidence?: "low" | "medium" | "high";
  error?: boolean;
  timestamp: Date;
};

// ============================================================================
// Helper Components
// ============================================================================

function ConfidenceBadge({ confidence }: { confidence: "low" | "medium" | "high" }) {
  const config = {
    low: {
      label: "Low Confidence",
      className: "bg-red-100 text-red-700 border-red-200",
      icon: AlertCircle,
    },
    medium: {
      label: "Medium Confidence",
      className: "bg-yellow-100 text-yellow-700 border-yellow-200",
      icon: Info,
    },
    high: {
      label: "High Confidence",
      className: "bg-green-100 text-green-700 border-green-200",
      icon: CheckCircle2,
    },
  };

  const { label, className, icon: Icon } = config[confidence];

  return (
    <Badge variant="outline" className={cn("gap-1", className)}>
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
}

function SourceTypeIcon({ type }: { type: string }) {
  const icons: Record<string, string> = {
    project: "📁",
    incident: "🚨",
    support: "🎫",
    goal: "🎯",
    team: "👥",
  };
  return <span>{icons[type] || "📄"}</span>;
}

function CitationCard({ citation }: { citation: Citation }) {
  return (
    <Link
      href={citation.url}
      className="flex items-start gap-3 p-3 rounded-lg border bg-muted/50 hover:bg-muted transition-colors group"
    >
      <div className="text-lg">
        <SourceTypeIcon type={citation.sourceType} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate group-hover:text-primary transition-colors">
          {citation.title}
        </p>
        <p className="text-xs text-muted-foreground capitalize">
          {citation.sourceType.replace("_", " ")}
        </p>
      </div>
      <div className="flex items-center gap-1 text-muted-foreground">
        <span className="text-xs">{Math.round(citation.similarity * 100)}%</span>
        <ExternalLink className="h-3 w-3" />
      </div>
    </Link>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  // Check if this is an Ollama setup message
  const isOllamaSetup = message.content?.includes("Ollama is not running");

  return (
    <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
      {/* Avatar */}
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
          isUser ? "bg-primary text-primary-foreground" : "bg-muted"
        )}
      >
        {isUser ? "U" : <Bot className="h-4 w-4" />}
      </div>

      {/* Content */}
      <div className={cn("flex-1 max-w-[80%] space-y-2", isUser && "items-end")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5",
            isUser
              ? "bg-primary text-primary-foreground rounded-tr-sm"
              : message.error
              ? isOllamaSetup 
                ? "bg-amber-50 border border-amber-200 text-amber-800 rounded-tl-sm"
                : "bg-red-50 border border-red-200 text-red-700 rounded-tl-sm"
              : "bg-muted rounded-tl-sm"
          )}
        >
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          {isOllamaSetup && (
            <div className="mt-3 p-3 bg-white/50 rounded-lg text-xs font-mono">
              <p className="font-semibold mb-2">Quick Setup:</p>
              <code className="block">ollama serve</code>
              <code className="block mt-1">ollama pull llama3.2</code>
              <code className="block mt-1">ollama pull nomic-embed-text</code>
            </div>
          )}
        </div>

        {/* Bullets */}
        {message.bullets && message.bullets.length > 0 && (
          <div className="px-4 py-3 bg-blue-50 border border-blue-100 rounded-lg">
            <div className="flex items-center gap-2 mb-2 text-blue-700">
              <Lightbulb className="h-4 w-4" />
              <span className="text-xs font-medium">Key Insights</span>
            </div>
            <ul className="space-y-1">
              {message.bullets.map((bullet, index) => (
                <li key={index} className="text-sm flex items-start gap-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Confidence Badge */}
        {message.confidence && (
          <div className="flex items-center gap-2">
            <ConfidenceBadge confidence={message.confidence} />
          </div>
        )}

        {/* Citations */}
        {message.citations && message.citations.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
              <FileText className="h-3 w-3" />
              Sources ({message.citations.length})
            </p>
            <div className="grid gap-2">
              {message.citations.slice(0, 4).map((citation) => (
                <CitationCard key={citation.id} citation={citation} />
              ))}
            </div>
          </div>
        )}

        {/* Timestamp */}
        <p className={cn("text-xs text-muted-foreground", isUser && "text-right")}>
          {message.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}

function SuggestedQuestions({ onSelect }: { onSelect: (q: string) => void }) {
  const questions = [
    "What projects are currently at risk?",
    "Show me recent incidents and their status",
    "Which goals are behind schedule?",
    "What support tickets need attention?",
    "Give me a summary of team workloads",
  ];

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground text-center">
        Try asking a question like:
      </p>
      <div className="flex flex-wrap gap-2 justify-center">
        {questions.map((q, i) => (
          <Button
            key={i}
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => onSelect(q)}
          >
            {q}
          </Button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Main Page Component
// ============================================================================

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (question: string) => {
    if (!question.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: question.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim() }),
      });

      const data = await response.json();

      if (data.error) {
        const errorMessage: Message = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.message || "An error occurred. Please try again.",
          error: true,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      } else {
        const assistantMessage: Message = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.data.answer,
          bullets: data.data.bullets,
          citations: data.data.citations,
          confidence: data.data.confidence,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (error) {
      console.error("Failed to get AI response:", error);
      toast.error("Failed to connect to AI service");

      const errorMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: "Sorry, I couldn't connect to the AI service. Please try again.",
        error: true,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSubmit(input);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Header */}
      <div className="mb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">AI Operations Assistant</h1>
            <p className="text-muted-foreground text-sm">
              Ask questions about your projects, incidents, goals, and more
            </p>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardHeader className="border-b py-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Conversation
            </CardTitle>
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMessages([])}
                className="text-xs"
              >
                Clear Chat
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 overflow-auto">
          <div className="min-h-full p-4" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[400px] py-12 space-y-6">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                  <Bot className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="text-center space-y-2">
                  <h3 className="font-semibold">Welcome to AI Assistant</h3>
                  <p className="text-sm text-muted-foreground max-w-md">
                    I can help you understand your operational data. Ask me about
                    projects, incidents, support tickets, goals, or team performance.
                  </p>
                </div>
                <SuggestedQuestions onSelect={handleSubmit} />
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                {isLoading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-2.5">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing your data...
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>

        <Separator />

        {/* Input Area */}
        <div className="p-4">
          <form onSubmit={handleFormSubmit} className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about projects, incidents, goals..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button type="submit" disabled={isLoading || !input.trim()}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground text-center mt-2">
            Answers are generated based on your organization's data with citations
          </p>
        </div>
      </Card>
    </div>
  );
}
