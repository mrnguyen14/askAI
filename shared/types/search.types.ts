export interface Note {
  id: string;
  documentId: string;
  content: string;
  summary: string;
  position: number;
  keywords: string[];
  sourceHeading: string | null;
  sourceLineStart: number | null;
  sourceLineEnd: number | null;
  createdAt: Date;
}

export interface SearchQuery {
  query: string;
  limit?: number;
  offset?: number;
  scoreThreshold?: number;
  documentIds?: string[];
}

export interface SearchResult {
  note: Note;
  document: {
    id: string;
    filename: string;
    title: string | null;
  };
  relevanceScore: number;
  matchedKeywords: string[];
}

export interface SearchResponse {
  success: boolean;
  data?: {
    results: SearchResult[];
    total: number;
    query: string;
    processingTime: number;
  };
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  metadata?: {
    timestamp: string;
  };
}

export interface SearchHistory {
  id: string;
  query: string;
  resultsCount: number;
  searchedAt: Date;
}
