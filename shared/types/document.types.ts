export interface Document {
  id: string;
  filename: string;
  filepath: string;
  title: string | null;
  fileHash: string;
  totalNotes: number;
  uploadDate: Date;
  lastProcessed: Date | null;
  metadata: Record<string, unknown> | null;
  status: DocumentStatus;
}

export enum DocumentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface DocumentMetadata {
  author?: string;
  tags?: string[];
  category?: string;
  [key: string]: unknown;
}

export interface DocumentUploadRequest {
  file: File;
  metadata?: DocumentMetadata;
}

export interface DocumentUploadResponse {
  success: boolean;
  data?: {
    documentId: string;
    filename: string;
    status: DocumentStatus;
  };
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}
