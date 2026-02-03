/**
 * AI Assistant API Route
 * 
 * POST /api/ai/ask
 * 
 * Accepts natural language questions and returns AI-generated answers
 * grounded in the organization's operational data using RAG.
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { answerWithRAG, isRAGError } from "@/lib/rag";
import { z } from "zod";

// Request validation schema
const requestSchema = z.object({
  question: z.string().min(3, "Question must be at least 3 characters").max(1000),
  conversationId: z.string().optional(),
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

    const { question } = validated.data;

    // Generate answer using RAG
    const result = await answerWithRAG(orgId, question);

    if (isRAGError(result)) {
      return NextResponse.json(
        {
          error: true,
          message: result.message,
          code: result.code,
        },
        { status: result.code === "RATE_LIMITED" ? 429 : 200 }
      );
    }

    // Return successful response
    return NextResponse.json({
      success: true,
      data: {
        answer: result.answer,
        bullets: result.bullets,
        citations: result.citations,
        confidence: result.confidence,
        chunksUsed: result.chunksUsed,
      },
    });
  } catch (error: any) {
    console.error("AI Ask API Error:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
        message: "An unexpected error occurred. Please try again.",
      },
      { status: 500 }
    );
  }
}

// Route segment config
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
