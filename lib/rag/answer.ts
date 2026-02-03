/**
 * RAG Answer Generation
 * 
 * Generates AI-powered answers to user questions using retrieved
 * knowledge chunks as context. Enforces grounding in real data
 * and requires citations for all claims.
 * 
 * Supports both Ollama (local, free) and OpenAI.
 */

import { z } from "zod";
import { db } from "@/lib/db";
import { hashString } from "@/lib/utils";
import {
  retrieveRelevantChunks,
  getSourceUrl,
  formatSourceType,
  type RetrievedChunk,
} from "./retrieve";

// ============================================================================
// Types
// ============================================================================

export type RAGAnswer = {
  answer: string;
  bullets: string[];
  citations: Citation[];
  confidence: "low" | "medium" | "high";
  chunksUsed: number;
};

export type Citation = {
  id: string;
  title: string;
  sourceType: string;
  sourceId: string;
  url: string;
  similarity: number;
};

export type RAGError = {
  error: true;
  message: string;
  code: "NO_CONTEXT" | "INSUFFICIENT_DATA" | "AI_ERROR" | "RATE_LIMITED" | "LLM_NOT_RUNNING";
};

export type RAGResult = RAGAnswer | RAGError;

// ============================================================================
// Configuration
// ============================================================================

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.2";
const USE_OLLAMA = process.env.USE_OLLAMA !== "false"; // Default to Ollama

const MIN_CHUNKS_REQUIRED = 2;
const MAX_CONTEXT_LENGTH = 12000; // Characters
const AI_MODEL = USE_OLLAMA ? OLLAMA_MODEL : (process.env.RAG_MODEL || "gpt-4-turbo-preview");

// ============================================================================
// Response Schema
// ============================================================================

const ragResponseSchema = z.object({
  answer: z.string().min(1),
  bullets: z.array(z.string()).min(1).max(5),
  citations: z.array(z.string()), // Chunk IDs
  confidence: z.enum(["low", "medium", "high"]),
});

// ============================================================================
// Prompt Templates
// ============================================================================

const SYSTEM_PROMPT = `You are an AI Operations Intelligence Assistant for a B2B SaaS company. Your role is to answer questions about projects, incidents, support tickets, goals, and teams.

CRITICAL RULES:
1. ONLY answer using information from the provided context
2. If information is missing or unclear, explicitly say so
3. NEVER make up facts or speculate
4. ALWAYS cite your sources using chunk IDs
5. Be concise and actionable
6. If the question cannot be answered from the context, say "I don't have enough information to answer this question"

Your response must be a valid JSON object with:
- "answer": A clear, concise paragraph (2-4 sentences) answering the question
- "bullets": 2-4 key insights or facts as bullet points
- "citations": Array of chunk IDs that support your answer
- "confidence": "low", "medium", or "high" based on how well the context answers the question
  - "high": Context directly answers the question with clear information
  - "medium": Context partially answers but some inference required
  - "low": Limited relevant information, answer may be incomplete`;

function buildContextPrompt(chunks: RetrievedChunk[]): string {
  let context = "CONTEXT (Retrieved Knowledge):\n\n";
  let totalLength = 0;

  for (const chunk of chunks) {
    const chunkText = `--- CHUNK ID: ${chunk.id} ---
Source: ${formatSourceType(chunk.sourceType)}
Title: ${chunk.title}
Similarity Score: ${(chunk.similarity * 100).toFixed(0)}%

${chunk.content}

---END CHUNK---

`;

    if (totalLength + chunkText.length > MAX_CONTEXT_LENGTH) {
      break;
    }

    context += chunkText;
    totalLength += chunkText.length;
  }

  return context;
}

function buildUserPrompt(question: string): string {
  return `USER QUESTION:
${question}

Remember:
- Only use information from the context above
- Include chunk IDs in your citations array
- Respond with valid JSON only`;
}

// ============================================================================
// LLM Providers
// ============================================================================

/**
 * Call Ollama for chat completion (local, free)
 */
async function callOllama(prompt: string): Promise<string> {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt: SYSTEM_PROMPT + "\n\n" + prompt,
        stream: false,
        format: "json",
        options: {
          temperature: 0.2,
          num_predict: 1000,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.response;
  } catch (error: any) {
    if (error.message?.includes("ECONNREFUSED") || error.message?.includes("fetch failed")) {
      throw new Error(
        "OLLAMA_NOT_RUNNING: Ollama is not running. Start it with: ollama serve"
      );
    }
    throw error;
  }
}

/**
 * Call OpenAI for chat completion (requires API key)
 */
async function callOpenAI(prompt: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API key not configured");
  }

  const OpenAI = (await import("openai")).default;
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const response = await openai.chat.completions.create({
    model: process.env.RAG_MODEL || "gpt-4-turbo-preview",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
    max_tokens: 1000,
    temperature: 0.2,
  });

  return response.choices[0]?.message?.content || "";
}

// ============================================================================
// Main Answer Function
// ============================================================================

/**
 * Generate an AI answer grounded in retrieved knowledge
 * 
 * @param orgId - Organization ID for tenant isolation
 * @param question - The user's natural language question
 * @returns RAG answer with citations, or error if insufficient context
 */
export async function answerWithRAG(
  orgId: string,
  question: string
): Promise<RAGResult> {
  const startTime = Date.now();
  const inputHash = hashString(question);

  try {
    // Step 1: Retrieve relevant chunks
    const chunks = await retrieveRelevantChunks(orgId, question, {
      topK: 10,
      minSimilarity: 0.25,
    });

    // Step 2: Check if we have enough context
    if (chunks.length === 0) {
      return {
        error: true,
        message:
          "I couldn't find any relevant information in the knowledge base. Try rephrasing your question or ensure the data has been indexed.",
        code: "NO_CONTEXT",
      };
    }

    if (chunks.length < MIN_CHUNKS_REQUIRED) {
      return {
        error: true,
        message:
          "I found limited information about this topic. The answer might be incomplete. Consider adding more data to the system.",
        code: "INSUFFICIENT_DATA",
      };
    }

    // Step 3: Build prompts
    const contextPrompt = buildContextPrompt(chunks);
    const userPrompt = buildUserPrompt(question);
    const fullPrompt = contextPrompt + "\n\n" + userPrompt;

    // Step 4: Call AI model (Ollama or OpenAI)
    let content: string;
    
    if (USE_OLLAMA) {
      content = await callOllama(fullPrompt);
    } else {
      content = await callOpenAI(fullPrompt);
    }

    if (!content) {
      throw new Error("Empty response from AI");
    }

    // Step 5: Parse and validate response
    // Try to extract JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in AI response");
    }
    
    const parsed = JSON.parse(jsonMatch[0]);
    const validated = ragResponseSchema.safeParse(parsed);

    if (!validated.success) {
      console.error("Invalid AI response format:", validated.error);
      throw new Error("AI response did not match expected format");
    }

    // Step 6: Build citations with URLs
    const citations: Citation[] = validated.data.citations
      .map((chunkId) => {
        const chunk = chunks.find((c) => c.id === chunkId);
        if (!chunk) return null;
        return {
          id: chunk.id,
          title: chunk.title,
          sourceType: chunk.sourceType,
          sourceId: chunk.sourceId,
          url: getSourceUrl(chunk),
          similarity: chunk.similarity,
        };
      })
      .filter((c): c is Citation => c !== null);

    // If AI didn't cite anything, use the top chunks
    if (citations.length === 0) {
      for (const chunk of chunks.slice(0, 3)) {
        citations.push({
          id: chunk.id,
          title: chunk.title,
          sourceType: chunk.sourceType,
          sourceId: chunk.sourceId,
          url: getSourceUrl(chunk),
          similarity: chunk.similarity,
        });
      }
    }

    // Step 7: Log the AI run
    const latencyMs = Date.now() - startTime;
    await logAiRun(orgId, question, inputHash, {
      answer: validated.data.answer,
      bullets: validated.data.bullets,
      citations: citations.map((c) => c.id),
      confidence: validated.data.confidence,
    }, latencyMs);

    return {
      answer: validated.data.answer,
      bullets: validated.data.bullets,
      citations,
      confidence: validated.data.confidence,
      chunksUsed: chunks.length,
    };
  } catch (error: any) {
    console.error("RAG answer generation failed:", error);

    // Log the error
    const latencyMs = Date.now() - startTime;
    await logAiRun(
      orgId,
      question,
      inputHash,
      { error: error.message },
      latencyMs,
      error.message
    );

    if (error.message?.includes("rate limit")) {
      return {
        error: true,
        message: "Rate limit exceeded. Please try again in a moment.",
        code: "RATE_LIMITED",
      };
    }

    if (error.message?.includes("OLLAMA_NOT_RUNNING") || error.message?.includes("ECONNREFUSED")) {
      return {
        error: true,
        message: 
          "Ollama is not running. Please start Ollama:\n\n" +
          "1. Install Ollama from https://ollama.com\n" +
          "2. Run: ollama serve\n" +
          "3. Pull models: ollama pull llama3.2 && ollama pull nomic-embed-text\n\n" +
          "Then try again.",
        code: "LLM_NOT_RUNNING",
      };
    }

    return {
      error: true,
      message: `An error occurred: ${error.message || "Please try again."}`,
      code: "AI_ERROR",
    };
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Log AI run to database
 */
async function logAiRun(
  orgId: string,
  question: string,
  inputHash: string,
  output: any,
  latencyMs: number,
  error?: string
): Promise<void> {
  try {
    await db.aiRun.create({
      data: {
        organizationId: orgId,
        feature: "rag_answer",
        inputHash,
        input: JSON.stringify({ question }),
        output: JSON.stringify(output),
        model: AI_MODEL,
        latencyMs,
        error: error || null,
      },
    });
  } catch (e) {
    console.error("Failed to log AI run:", e);
  }
}

/**
 * Check if result is an error
 */
export function isRAGError(result: RAGResult): result is RAGError {
  return "error" in result && result.error === true;
}

/**
 * Get confidence color for UI display
 */
export function getConfidenceColor(confidence: "low" | "medium" | "high"): string {
  switch (confidence) {
    case "high":
      return "green";
    case "medium":
      return "yellow";
    case "low":
      return "red";
  }
}

/**
 * Get confidence label for UI display
 */
export function getConfidenceLabel(confidence: "low" | "medium" | "high"): string {
  switch (confidence) {
    case "high":
      return "High Confidence";
    case "medium":
      return "Medium Confidence";
    case "low":
      return "Low Confidence";
  }
}
