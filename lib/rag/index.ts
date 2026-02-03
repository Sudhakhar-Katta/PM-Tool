/**
 * RAG System Barrel Export
 * 
 * Central export point for all RAG functionality.
 */

// Embedding
export {
  embedText,
  embedTextBatch,
  cosineSimilarity,
  parseEmbedding,
  serializeEmbedding,
  EMBEDDING_CONFIG,
} from "./embed";

// Ingestion
export {
  ingestEntity,
  ingestAllByType,
  ingestAll,
  clearKnowledgeBase,
  type SourceType,
  type ChunkData,
} from "./ingest";

// Retrieval
export {
  retrieveRelevantChunks,
  retrieveWithContext,
  getKnowledgeBaseStats,
  searchByKeyword,
  getSourceUrl,
  formatSourceType,
  type RetrievedChunk,
  type RetrievalOptions,
} from "./retrieve";

// Answer Generation
export {
  answerWithRAG,
  isRAGError,
  getConfidenceColor,
  getConfidenceLabel,
  type RAGAnswer,
  type RAGError,
  type RAGResult,
  type Citation,
} from "./answer";
