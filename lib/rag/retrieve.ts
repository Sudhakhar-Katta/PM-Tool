/**
 * RAG Retrieval System
 * 
 * Retrieves relevant knowledge chunks based on semantic similarity
 * to the user's question. Uses cosine similarity for vector matching.
 */

import { db } from "@/lib/db";
import { embedText, cosineSimilarity, parseEmbedding } from "./embed";
import type { KnowledgeChunk } from "@prisma/client";

// ============================================================================
// Types
// ============================================================================

export type RetrievedChunk = {
  id: string;
  sourceType: string;
  sourceId: string;
  title: string;
  content: string;
  similarity: number;
  metadata: Record<string, any> | null;
};

export type RetrievalOptions = {
  topK?: number;
  minSimilarity?: number;
  sourceTypes?: string[];
};

// ============================================================================
// Configuration
// ============================================================================

const DEFAULT_TOP_K = 8;
const DEFAULT_MIN_SIMILARITY = 0.3; // Minimum similarity threshold

// ============================================================================
// Main Retrieval Function
// ============================================================================

/**
 * Retrieve relevant knowledge chunks based on a question
 * 
 * @param orgId - Organization ID for tenant isolation
 * @param question - The user's natural language question
 * @param options - Retrieval options (topK, minSimilarity, sourceTypes)
 * @returns Array of retrieved chunks sorted by similarity
 */
export async function retrieveRelevantChunks(
  orgId: string,
  question: string,
  options: RetrievalOptions = {}
): Promise<RetrievedChunk[]> {
  const {
    topK = DEFAULT_TOP_K,
    minSimilarity = DEFAULT_MIN_SIMILARITY,
    sourceTypes,
  } = options;

  // Generate embedding for the question
  const questionEmbedding = await embedText(question);

  // Fetch all chunks for this organization
  // Note: For production at scale, consider using a vector database like Pinecone or pgvector
  const whereClause: any = { organizationId: orgId };
  
  if (sourceTypes && sourceTypes.length > 0) {
    whereClause.sourceType = { in: sourceTypes };
  }

  const chunks = await db.knowledgeChunk.findMany({
    where: whereClause,
    select: {
      id: true,
      sourceType: true,
      sourceId: true,
      title: true,
      content: true,
      embedding: true,
      metadata: true,
    },
  });

  if (chunks.length === 0) {
    return [];
  }

  // Calculate similarity for each chunk
  const scoredChunks: RetrievedChunk[] = [];

  for (const chunk of chunks) {
    const chunkEmbedding = parseEmbedding(chunk.embedding);
    
    if (chunkEmbedding.length === 0) {
      continue;
    }

    const similarity = cosineSimilarity(questionEmbedding, chunkEmbedding);

    if (similarity >= minSimilarity) {
      scoredChunks.push({
        id: chunk.id,
        sourceType: chunk.sourceType,
        sourceId: chunk.sourceId,
        title: chunk.title,
        content: chunk.content,
        similarity,
        metadata: chunk.metadata ? JSON.parse(chunk.metadata) : null,
      });
    }
  }

  // Sort by similarity (descending) and take top K
  scoredChunks.sort((a, b) => b.similarity - a.similarity);

  return scoredChunks.slice(0, topK);
}

/**
 * Retrieve chunks with contextual expansion
 * 
 * If a chunk is part of a larger document, also retrieve adjacent chunks
 * to provide more context.
 */
export async function retrieveWithContext(
  orgId: string,
  question: string,
  options: RetrievalOptions = {}
): Promise<RetrievedChunk[]> {
  const chunks = await retrieveRelevantChunks(orgId, question, options);

  if (chunks.length === 0) {
    return [];
  }

  // Find related chunks (same sourceId) and include them
  const sourceIds = Array.from(new Set(chunks.map((c) => c.sourceId)));
  const relatedChunks = await db.knowledgeChunk.findMany({
    where: {
      organizationId: orgId,
      sourceId: { in: sourceIds },
      id: { notIn: chunks.map((c) => c.id) },
    },
    select: {
      id: true,
      sourceType: true,
      sourceId: true,
      title: true,
      content: true,
      metadata: true,
    },
    take: 4, // Limit additional context
  });

  // Add related chunks with lower similarity
  const expandedChunks = [
    ...chunks,
    ...relatedChunks.map((chunk) => ({
      ...chunk,
      similarity: 0.5, // Lower similarity for context chunks
      metadata: chunk.metadata ? JSON.parse(chunk.metadata) : null,
    })),
  ];

  // Deduplicate and re-sort
  const seen = new Set<string>();
  return expandedChunks.filter((chunk) => {
    if (seen.has(chunk.id)) return false;
    seen.add(chunk.id);
    return true;
  });
}

/**
 * Get statistics about the knowledge base for an organization
 */
export async function getKnowledgeBaseStats(orgId: string): Promise<{
  totalChunks: number;
  bySourceType: Record<string, number>;
  lastUpdated: Date | null;
}> {
  const chunks = await db.knowledgeChunk.findMany({
    where: { organizationId: orgId },
    select: {
      sourceType: true,
      createdAt: true,
    },
  });

  const bySourceType: Record<string, number> = {};
  let lastUpdated: Date | null = null;

  for (const chunk of chunks) {
    bySourceType[chunk.sourceType] = (bySourceType[chunk.sourceType] || 0) + 1;
    if (!lastUpdated || chunk.createdAt > lastUpdated) {
      lastUpdated = chunk.createdAt;
    }
  }

  return {
    totalChunks: chunks.length,
    bySourceType,
    lastUpdated,
  };
}

/**
 * Search for chunks by keyword (fallback for when embeddings fail)
 */
export async function searchByKeyword(
  orgId: string,
  keyword: string,
  topK: number = 5
): Promise<RetrievedChunk[]> {
  const chunks = await db.knowledgeChunk.findMany({
    where: {
      organizationId: orgId,
      OR: [
        { title: { contains: keyword } },
        { content: { contains: keyword } },
      ],
    },
    take: topK,
    orderBy: { createdAt: "desc" },
  });

  return chunks.map((chunk) => ({
    id: chunk.id,
    sourceType: chunk.sourceType,
    sourceId: chunk.sourceId,
    title: chunk.title,
    content: chunk.content,
    similarity: 0.7, // Fixed similarity for keyword matches
    metadata: chunk.metadata ? JSON.parse(chunk.metadata) : null,
  }));
}

/**
 * Build source URL for a retrieved chunk
 */
export function getSourceUrl(chunk: RetrievedChunk): string {
  const baseUrl = "/app";
  
  switch (chunk.sourceType) {
    case "project":
      return `${baseUrl}/projects/${chunk.sourceId}`;
    case "incident":
      return `${baseUrl}/incidents/${chunk.sourceId}`;
    case "support":
      return `${baseUrl}/support/${chunk.sourceId}`;
    case "goal":
      return `${baseUrl}/goals/${chunk.sourceId}`;
    case "team":
      return `${baseUrl}/teams/${chunk.sourceId}`;
    default:
      return baseUrl;
  }
}

/**
 * Format source type for display
 */
export function formatSourceType(sourceType: string): string {
  const mapping: Record<string, string> = {
    project: "Project",
    incident: "Incident",
    support: "Support Ticket",
    goal: "Monthly Goal",
    team: "Team",
  };
  return mapping[sourceType] || sourceType;
}
