-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename VARCHAR(255) NOT NULL,
  filepath TEXT NOT NULL,
  title TEXT,
  file_hash VARCHAR(64) UNIQUE NOT NULL,
  total_notes INTEGER DEFAULT 0,
  upload_date TIMESTAMP DEFAULT NOW(),
  last_processed TIMESTAMP,
  metadata JSONB,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed'))
);

-- Create notes table
CREATE TABLE IF NOT EXISTS notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  summary TEXT NOT NULL,
  position INTEGER NOT NULL,
  keywords TEXT[],
  embedding vector(768),
  created_at TIMESTAMP DEFAULT NOW(),
  source_heading TEXT,
  source_line_start INTEGER,
  source_line_end INTEGER
);

-- Create search history table
CREATE TABLE IF NOT EXISTS search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query TEXT NOT NULL,
  query_embedding vector(768),
  results_count INTEGER,
  searched_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for documents
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_upload_date ON documents(upload_date DESC);
CREATE INDEX IF NOT EXISTS idx_documents_file_hash ON documents(file_hash);

-- Create indexes for notes
CREATE INDEX IF NOT EXISTS idx_notes_document_id ON notes(document_id);
CREATE INDEX IF NOT EXISTS idx_notes_keywords ON notes USING GIN(keywords);
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);

-- Create vector similarity index for notes (using IVFFlat)
-- IVFFlat is faster for larger datasets
CREATE INDEX IF NOT EXISTS idx_notes_embedding ON notes USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Create index for search history
CREATE INDEX IF NOT EXISTS idx_search_history_searched_at ON search_history(searched_at DESC);
CREATE INDEX IF NOT EXISTS idx_search_history_embedding ON search_history USING ivfflat (query_embedding vector_cosine_ops) WITH (lists = 100);

-- Add comments for documentation
COMMENT ON TABLE documents IS 'Stores metadata about uploaded markdown documents';
COMMENT ON TABLE notes IS 'Stores individual note chunks from documents with embeddings';
COMMENT ON TABLE search_history IS 'Tracks search queries for analytics';
COMMENT ON COLUMN notes.embedding IS '768-dimensional vector from Gemini text-embedding-004 model';
