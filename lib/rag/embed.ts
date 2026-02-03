/**
 * Embedding Function for RAG System
 * 
 * Converts text to vector embeddings using Ollama (local) or OpenAI.
 * Default: Ollama for free local embeddings
 */

// Configuration
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "nomic-embed-text";

/**
 * Generate embedding vector for a text string
 * 
 * @param text - The text to embed
 * @returns Array of floating point numbers representing the embedding
 */
export async function embedText(text: string): Promise<number[]> {
  if (!text || text.trim().length === 0) {
    throw new Error("Cannot embed empty text");
  }

  // Truncate if too long
  const truncatedText = text.slice(0, 8000);
  return embedWithOllama(truncatedText);
}

/**
 * Generate embedding using Ollama (local, free)
 */
async function embedWithOllama(text: string): Promise<number[]> {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        prompt: text,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.embedding;
  } catch (error: any) {
    if (error.message?.includes("ECONNREFUSED") || error.message?.includes("fetch failed")) {
      throw new Error(
        "Ollama is not running. Please start Ollama with: ollama serve\n" +
        "Then pull the embedding model: ollama pull nomic-embed-text"
      );
    }
    console.error("Failed to generate Ollama embedding:", error.message);
    throw new Error(`Ollama embedding failed: ${error.message}`);
  }
}

/**
 * Generate embedding using OpenAI (requires API key)
 */


/**
 * Generate embeddings for multiple texts in batch
 * 
 * @param texts - Array of texts to embed
 * @returns Array of embedding vectors
 */
export async function embedTextBatch(texts: string[]): Promise<number[][]> {
  if (!texts || texts.length === 0) {
    return [];
  }

  // Filter out empty texts and truncate
  const validTexts = texts
    .filter((t) => t && t.trim().length > 0)
    .map((t) => t.slice(0, 30000));

  if (validTexts.length === 0) {
    return [];
  }
  return Promise.all(validTexts.map((t) => embedText(t)));
}

/**
 * Calculate cosine similarity between two embedding vectors
 * 
 * @param a - First embedding vector
 * @param b - Second embedding vector
 * @returns Similarity score between -1 and 1 (higher is more similar)
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Parse embedding from database string format
 * 
 * @param embeddingStr - JSON string representation of embedding
 * @returns Parsed embedding array
 */
export function parseEmbedding(embeddingStr: string): number[] {
  try {
    return JSON.parse(embeddingStr);
  } catch {
    console.error("Failed to parse embedding string");
    return [];
  }
}

/**
 * Serialize embedding to database string format
 * 
 * @param embedding - Embedding array
 * @returns JSON string representation
 */
export function serializeEmbedding(embedding: number[]): string {
  return JSON.stringify(embedding);
}

// Export configuration for testing
export const EMBEDDING_CONFIG = {
  model: EMBEDDING_MODEL,
  baseUrl: OLLAMA_BASE_URL,
};
