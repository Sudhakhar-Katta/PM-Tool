import OpenAI from "openai";
import { db } from "@/lib/db";
import { hashString } from "@/lib/utils";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface AiCallOptions {
  organizationId: string;
  feature: string;
  prompt: string;
  input: any;
  model?: string;
  maxTokens?: number;
}

export interface AiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  cached?: boolean;
}

// Rate limiting check
async function checkRateLimit(organizationId: string): Promise<boolean> {
  const limit = parseInt(process.env.AI_RATE_LIMIT_PER_ORG_PER_HOUR || "100");
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const count = await db.aiRun.count({
    where: {
      organizationId,
      createdAt: { gte: oneHourAgo },
    },
  });

  return count < limit;
}

// Check for cached response
async function getCachedResponse(
  organizationId: string,
  feature: string,
  inputHash: string
): Promise<any | null> {
  const cached = await db.aiRun.findFirst({
    where: {
      organizationId,
      feature,
      inputHash,
      error: null,
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) }, // 1 hour cache
    },
    orderBy: { createdAt: "desc" },
  });

  if (cached?.output) {
    try {
      return JSON.parse(cached.output);
    } catch {
      return null;
    }
  }
  return null;
}

export async function callAi<T>(options: AiCallOptions): Promise<AiResponse<T>> {
  const { organizationId, feature, prompt, input, model = "gpt-4-turbo-preview", maxTokens = 1000 } = options;
  const inputHash = hashString(JSON.stringify(input));

  try {
    // Check rate limit
    const withinLimit = await checkRateLimit(organizationId);
    if (!withinLimit) {
      return { success: false, error: "Rate limit exceeded. Please try again later." };
    }

    // Check cache
    const cached = await getCachedResponse(organizationId, feature, inputHash);
    if (cached) {
      return { success: true, data: cached as T, cached: true };
    }

    // Make API call
    const startTime = Date.now();
    
    const response = await openai.chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content: "You are an AI assistant for OpsCopilot, a B2B operations management platform. Provide concise, actionable insights. Always respond with valid JSON.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: maxTokens,
      temperature: 0.3,
    });

    const latencyMs = Date.now() - startTime;
    const content = response.choices[0]?.message?.content;

    if (!content) {
      throw new Error("Empty response from AI");
    }

    const parsed = JSON.parse(content);

    // Log the AI run
    await db.aiRun.create({
      data: {
        organizationId,
        feature,
        inputHash,
        input: JSON.stringify(input),
        output: JSON.stringify(parsed),
        model,
        latencyMs,
      },
    });

    return { success: true, data: parsed as T };
  } catch (error: any) {
    console.error("AI call failed:", error);

    // Log the error
    await db.aiRun.create({
      data: {
        organizationId,
        feature,
        inputHash,
        input: JSON.stringify(input),
        output: "{}",
        model: model || "gpt-4-turbo-preview",
        latencyMs: 0,
        error: error.message,
      },
    });

    return { success: false, error: error.message };
  }
}
