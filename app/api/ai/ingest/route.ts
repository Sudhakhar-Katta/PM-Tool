/**
 * Knowledge Base Ingestion API Route
 * 
 * POST /api/ai/ingest
 * 
 * Triggers ingestion of operational data into the RAG knowledge base.
 * Admin only.
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  ingestEntity,
  ingestAllByType,
  ingestAll,
  clearKnowledgeBase,
  getKnowledgeBaseStats,
  type SourceType,
} from "@/lib/rag";
import { z } from "zod";

// Request validation schema
const requestSchema = z.object({
  action: z.enum(["ingest_entity", "ingest_type", "ingest_all", "clear", "stats"]),
  sourceType: z.enum(["project", "incident", "support", "goal", "team"]).optional(),
  sourceId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }

    // Check if user is admin or manager (allow managers to ingest too)
    if (session.user.role !== "ADMIN" && session.user.role !== "MANAGER") {
      return NextResponse.json(
        { error: "Admin or Manager access required for knowledge base management." },
        { status: 403 }
      );
    }

    const orgId = session.user.organizationId;

    if (!orgId) {
      return NextResponse.json(
        { error: "Organization not found." },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();
    const validated = requestSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid request",
          details: validated.error.errors.map((e) => e.message),
        },
        { status: 400 }
      );
    }

    const { action, sourceType, sourceId } = validated.data;

    switch (action) {
      case "ingest_entity": {
        if (!sourceType || !sourceId) {
          return NextResponse.json(
            { error: "sourceType and sourceId required for ingest_entity" },
            { status: 400 }
          );
        }

        const count = await ingestEntity(orgId, sourceType as SourceType, sourceId);
        return NextResponse.json({
          success: true,
          message: `Ingested ${count} chunk(s) for ${sourceType}/${sourceId}`,
          count,
        });
      }

      case "ingest_type": {
        if (!sourceType) {
          return NextResponse.json(
            { error: "sourceType required for ingest_type" },
            { status: 400 }
          );
        }

        const result = await ingestAllByType(orgId, sourceType as SourceType);
        return NextResponse.json({
          success: true,
          message: `Ingested ${result.ingested} chunks from ${result.total} ${sourceType}(s)`,
          ...result,
        });
      }

      case "ingest_all": {
        const results = await ingestAll(orgId);
        const totalIngested = Object.values(results).reduce(
          (sum, r) => sum + r.ingested,
          0
        );
        return NextResponse.json({
          success: true,
          message: `Ingested ${totalIngested} total chunks`,
          results,
        });
      }

      case "clear": {
        const deleted = await clearKnowledgeBase(orgId);
        return NextResponse.json({
          success: true,
          message: `Cleared ${deleted} chunks from knowledge base`,
          deleted,
        });
      }

      case "stats": {
        const stats = await getKnowledgeBaseStats(orgId);
        return NextResponse.json({
          success: true,
          stats,
        });
      }

      default:
        return NextResponse.json(
          { error: "Unknown action" },
          { status: 400 }
        );
    }
  } catch (error: any) {
    console.error("Ingestion API Error:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
        message: error.message || "An unexpected error occurred",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const orgId = session.user.organizationId;

    if (!orgId) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 400 }
      );
    }

    const stats = await getKnowledgeBaseStats(orgId);
    return NextResponse.json({ success: true, stats });
  } catch (error: any) {
    console.error("Ingestion Stats API Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
