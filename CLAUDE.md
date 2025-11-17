# Project: Markdown Knowledge Base - Semantic Search System

## Project Overview
A semantic search application that processes Markdown files, breaks them into contextual notes, vectorizes content, and enables intelligent retrieval based on semantic similarity. Users can query in natural language and receive relevant passages ranked by relevance.

## Core Purpose
Transform static Markdown documents into a searchable, semantic knowledge base where users can find relevant information through natural language queries, not just keyword matching.

## Tech Stack

### Backend
- **Runtime**: Node.js 20+ with TypeScript
- **Framework**: Express.js or Fastify
- **Database**: 
  - PostgreSQL 15+ (metadata, structured data)
  - pgvector extension (vector storage and similarity search)
- **Vector Embeddings**: Google Gemini Flash 2.5 API (text-embedding)
- **Text Processing**: 
  - markdown-it (parsing)
  - unified/remark (advanced MD processing)
  - natural or compromise (NLP for keyword extraction)

### Frontend
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **UI Library**: Tailwind CSS + shadcn/ui components
- **State Management**: Zustand or React Query
- **Markdown Rendering**: react-markdown + rehype/remark plugins

### Infrastructure
- **File Storage**: Local filesystem or S3-compatible storage
- **Caching**: Redis (optional, for frequent queries)
- **Queue**: Bull/BullMQ (for async file processing)
- **API Documentation**: OpenAPI/Swagger

## System Architecture
```
┌─────────────────┐
│   Frontend      │
│   (React)       │
└────────┬────────┘
         │ HTTP/REST
         ↓
┌─────────────────┐
│   API Server    │
│   (Express)     │
└────────┬────────┘
         │
    ┌────┴─────┬──────────┬─────────┐
    ↓          ↓          ↓         ↓
┌────────┐ ┌────────┐ ┌──────┐ ┌─────────┐
│PostgreSQL│ │ Gemini │ │Queue │ │  File   │
│+pgvector│ │  API   │ │      │ │ Storage │
└─────────┘ └────────┘ └──────┘ └─────────┘
```

## Data Model

### 1. Documents Table
```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename VARCHAR(255) NOT NULL,
  filepath TEXT NOT NULL,
  title TEXT,
  file_hash VARCHAR(64) UNIQUE NOT NULL, -- SHA256 for duplicate detection
  total_notes INTEGER DEFAULT 0,
  upload_date TIMESTAMP DEFAULT NOW(),
  last_processed TIMESTAMP,
  metadata JSONB, -- custom metadata
  status VARCHAR(20) DEFAULT 'pending' -- pending, processing, completed, failed
);
```

### 2. Notes Table
```sql
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  summary TEXT NOT NULL, -- summary of parent document
  position INTEGER NOT NULL, -- order in original document
  keywords TEXT[], -- extracted keywords
  embedding vector(768), -- Gemini embedding dimension
  created_at TIMESTAMP DEFAULT NOW(),
  
  -- Metadata from source
  source_heading TEXT, -- nearest heading in MD
  source_line_start INTEGER,
  source_line_end INTEGER
);

-- Index for vector similarity search
CREATE INDEX ON notes USING ivfflat (embedding vector_cosine_ops);
CREATE INDEX ON notes (document_id);
CREATE INDEX ON notes USING GIN (keywords);
```

### 3. Search History (Optional)
```sql
CREATE TABLE search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query TEXT NOT NULL,
  query_embedding vector(768),
  results_count INTEGER,
  searched_at TIMESTAMP DEFAULT NOW()
);
```

## Core Features & Implementation Strategy

### Feature 1: Document Upload & Processing

**User Flow:**
1. User uploads one or multiple .md files
2. System validates files (size, format)
3. Files queued for processing
4. Background job processes each file
5. User notified when processing complete

**Processing Pipeline:**
```
Upload → Validation → Hash Check → Parse MD → Split into Notes 
→ Extract Keywords → Generate Summary → Create Embeddings → Store DB
```

**Implementation Details:**
```typescript
// Processing steps
1. Parse Markdown:
   - Extract headings hierarchy (H1, H2, H3...)
   - Identify paragraphs, code blocks, lists
   - Preserve metadata (frontmatter)

2. Split into Notes:
   - Each paragraph = 1 note
   - Keep notes between 50-500 words
   - If paragraph > 500 words, split at sentence boundaries
   - Preserve context: nearest heading, position

3. Generate Document Summary:
   - Use Gemini Flash 2.5: "Summarize this document in 2-3 sentences"
   - Store summary, prepend to each note

4. Extract Keywords:
   - Use NLP library to extract key phrases
   - TF-IDF or keyword extraction algorithm
   - Store top 5-10 keywords per note

5. Generate Embeddings:
   - Call Gemini API for each note content
   - Batch requests (10-20 notes per call for efficiency)
   - Store 768-dimension vector

6. Store in Database:
   - Transaction: document + all notes
   - Rollback on failure
```

### Feature 2: Semantic Search

**User Flow:**
1. User types query in search box
2. System shows real-time results as user types (debounced)
3. Results displayed with highlights and context
4. User can click to see full document

**Search Algorithm:**
```
Query → Generate Query Embedding → Vector Similarity Search 
→ Rank Results → Augment with Context → Return
```

**Implementation Details:**
```typescript
// Search process
1. Generate Query Embedding:
   - Call Gemini API with user query
   - Get 768-dim vector

2. Vector Similarity Search:
   - Use pgvector cosine similarity
   - Query: SELECT * FROM notes 
            ORDER BY embedding <=> $query_vector 
            LIMIT 50

3. Hybrid Ranking (Optional Enhancement):
   - Vector similarity score (0.7 weight)
   - Keyword match score (0.2 weight)
   - Recency score (0.1 weight)
   - Combine scores for final ranking

4. Result Formatting:
   - Include note content
   - Include document summary (from note)
   - Include source metadata (filename, heading, line numbers)
   - Include similarity score
   - Highlight matching keywords in content

5. Return top 20 results sorted by relevance
```

### Feature 3: Result Display & Interaction

**UI Components:**
- Search bar (with autocomplete/suggestions)
- Results list with cards
- Document viewer/modal
- Filters (by document, date, score threshold)

**Each Result Card Shows:**
```
┌─────────────────────────────────────┐
│ 📄 Document: [filename.md]         │
│ 📊 Relevance: ████████░░ 87%       │
│ 📝 Summary: [doc summary...]       │
│                                     │
│ [Highlighted matching content...]   │
│                                     │
│ 📍 Source: Heading > Subheading    │
│ 🔗 Lines 45-52                     │
│ 🏷️ Tags: keyword1, keyword2        │
└─────────────────────────────────────┘
```

## Gemini Flash 2.5 API Integration Points

### 1. Document Summarization
```typescript
// When processing new document
async function generateDocumentSummary(fullText: string): Promise<string> {
  const prompt = `Summarize the following document in 2-3 concise sentences. 
  Focus on the main topic and key points:
  
  ${fullText}`;
  
  return await callGeminiAPI(prompt);
}
```

### 2. Text Embedding Generation
```typescript
// For both notes and queries
async function generateEmbedding(text: string): Promise<number[]> {
  // Use Gemini's embedding endpoint
  // embedding-001 model or similar
  const response = await geminiClient.embedContent({
    model: 'models/text-embedding-004',
    content: text
  });
  
  return response.embedding.values; // 768-dim vector
}
```

### 3. Optional: Smart Keyword Extraction
```typescript
// Enhanced keyword extraction with AI
async function extractKeywords(text: string): Promise<string[]> {
  const prompt = `Extract 5-7 key technical terms or concepts from this text.
  Return only the keywords, comma-separated:
  
  ${text}`;
  
  const result = await callGeminiAPI(prompt);
  return result.split(',').map(k => k.trim());
}
```

### 4. Optional: Query Enhancement
```typescript
// Improve user query before search
async function enhanceQuery(userQuery: string): Promise<string> {
  const prompt = `Rephrase this search query to be more specific and searchable,
  preserving the original intent:
  
  "${userQuery}"`;
  
  return await callGeminiAPI(prompt);
}
```

## Folder Structure
```
/backend
  /src
    /api
      /routes
        - documents.routes.ts    # Upload, list, delete
        - search.routes.ts       # Search endpoint
        - health.routes.ts       # Health check
      /controllers
        - documents.controller.ts
        - search.controller.ts
      /middleware
        - auth.middleware.ts     # Optional: authentication
        - validation.middleware.ts
        - error.middleware.ts
    /services
      - document-processor.service.ts  # Main processing logic
      - embedding.service.ts           # Gemini API calls
      - search.service.ts              # Search logic
      - keyword-extractor.service.ts   # Keyword extraction
    /models
      - document.model.ts
      - note.model.ts
      - search-result.model.ts
    /database
      - connection.ts
      - migrations/
        - 001_initial_schema.sql
        - 002_add_indexes.sql
    /queues
      - document-processing.queue.ts   # Bull queue
      - workers.ts                     # Queue workers
    /utils
      - markdown-parser.ts
      - text-splitter.ts
      - file-hasher.ts
      - logger.ts
    /config
      - database.config.ts
      - gemini.config.ts
      - app.config.ts
    - app.ts
    - server.ts

/frontend
  /src
    /components
      /search
        - SearchBar.tsx
        - SearchResults.tsx
        - ResultCard.tsx
        - SearchFilters.tsx
      /documents
        - DocumentUpload.tsx
        - DocumentList.tsx
        - DocumentViewer.tsx
      /common
        - Header.tsx
        - Layout.tsx
        - LoadingSpinner.tsx
    /hooks
      - useSearch.ts
      - useDocuments.ts
      - useDebounce.ts
    /services
      - api.service.ts              # Axios instance
      - search-api.service.ts
      - document-api.service.ts
    /types
      - document.types.ts
      - search.types.ts
      - api.types.ts
    /utils
      - highlighter.ts              # Highlight search terms
      - markdown-renderer.ts
    /pages
      - HomePage.tsx
      - SearchPage.tsx
      - DocumentsPage.tsx
    - App.tsx
    - main.tsx

/shared
  /types                            # Shared TypeScript types
    - document.types.ts
    - search.types.ts

/.github
  /workflows
    - ci.yml                        # Test & lint
    - deploy.yml                    # Deployment

/docker
  - Dockerfile.backend
  - Dockerfile.frontend
  - docker-compose.yml

- .env.example
- .gitignore
- README.md
- CLAUDE.md
- package.json
- tsconfig.json
```

## Coding Standards

### TypeScript
- **Strict mode enabled**: `"strict": true` in tsconfig.json
- **No implicit any**: All types must be explicit
- **Interfaces over types**: Use `interface` for object shapes
- **Functional programming**: Prefer pure functions, immutability
- **Async/await**: Use over .then() chains
- **Error handling**: Try-catch blocks with typed errors

### Naming Conventions
- **Files**: kebab-case (document-processor.service.ts)
- **Classes**: PascalCase (DocumentProcessor)
- **Functions/Variables**: camelCase (generateEmbedding)
- **Constants**: UPPER_SNAKE_CASE (MAX_FILE_SIZE)
- **Interfaces**: PascalCase with descriptive names (SearchResult, DocumentMetadata)
- **Types**: PascalCase ending in Type (ResponseType, ConfigType)

### Code Organization
- **Single Responsibility**: Each function does one thing
- **Max function length**: 50 lines (extract helpers if longer)
- **Max file length**: 300 lines (split into modules if longer)
- **DRY principle**: Extract reusable logic
- **Dependency injection**: Pass dependencies as parameters

### API Design
- **RESTful conventions**:
  - GET /api/documents - List all documents
  - POST /api/documents - Upload new document
  - GET /api/documents/:id - Get specific document
  - DELETE /api/documents/:id - Delete document
  - POST /api/search - Search notes
  - GET /api/documents/:id/notes - Get notes for document

- **Response format**:
```typescript
{
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    total?: number;
    page?: number;
    timestamp: string;
  };
}
```

- **HTTP Status Codes**:
  - 200: Success
  - 201: Created
  - 400: Bad Request (validation error)
  - 404: Not Found
  - 500: Internal Server Error

### Database Queries
- **Use parameterized queries**: Prevent SQL injection
- **Transactions**: For multi-step operations
- **Indexes**: On frequently queried columns
- **Connection pooling**: Reuse connections
- **Query optimization**: Use EXPLAIN ANALYZE

### Error Handling
```typescript
// Custom error classes
class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

class DatabaseError extends Error {
  constructor(message: string, public originalError?: Error) {
    super(message);
    this.name = 'DatabaseError';
  }
}

// Centralized error handling
app.use((err, req, res, next) => {
  logger.error(err);
  
  if (err instanceof ValidationError) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: err.message,
        field: err.field
      }
    });
  }
  
  // ... handle other error types
});
```

## Testing Strategy

### Unit Tests (Jest)
- Test pure functions and utilities
- Test services in isolation (mock dependencies)
- Test data transformations
- **Coverage target**: 85%+

### Integration Tests
- Test API endpoints
- Test database operations
- Test queue processing
- Use test database

### E2E Tests (Optional - Playwright/Cypress)
- Test critical user flows:
  1. Upload document → Process → Search
  2. Search → View result → Navigate to document

### Test Files
- Naming: `*.test.ts` or `*.spec.ts`
- Location: Next to source file or in `/tests` folder
- Structure:
```typescript
describe('DocumentProcessor', () => {
  describe('splitIntoNotes', () => {
    it('should split long paragraphs at sentence boundaries', () => {
      // Arrange
      const longParagraph = '...';
      
      // Act
      const notes = splitIntoNotes(longParagraph);
      
      // Assert
      expect(notes.length).toBeGreaterThan(1);
      expect(notes[0].content.length).toBeLessThan(500);
    });
  });
});
```

## Performance Requirements

### Backend
- **Document processing**: < 5 seconds per 1MB file
- **Search latency**: < 500ms for queries (p95)
- **API response time**: < 200ms (non-search endpoints)
- **Concurrent processing**: Handle 10 files simultaneously
- **Database connections**: Pool of 20 connections

### Frontend
- **Initial load**: < 2 seconds
- **Search response rendering**: < 100ms after API response
- **File upload feedback**: Real-time progress bar
- **Debounce search**: 300ms delay

### Scalability
- **Database**: Support 100K+ notes
- **Vector search**: Optimize with IVFFlat index
- **Caching**: Cache frequent queries (Redis)
- **Batch processing**: Process embeddings in batches of 20

## Security Guidelines

### API Security
- **Rate limiting**: 100 requests/minute per IP
- **Input validation**: Validate all user inputs
- **File upload validation**:
  - Max size: 10MB per file
  - Allowed extensions: .md only
  - Scan for malicious content
- **CORS**: Configure allowed origins
- **Helmet.js**: Security headers

### Data Security
- **SQL injection**: Use parameterized queries only
- **XSS prevention**: Sanitize markdown output
- **Secrets management**: Use environment variables
- **API key protection**: Never commit to Git
- **Database encryption**: Encrypt sensitive columns (if needed)

### Environment Variables
```bash
# Required in .env
DATABASE_URL=postgresql://...
GEMINI_API_KEY=...
NODE_ENV=development|production
PORT=3000
MAX_FILE_SIZE=10485760
UPLOAD_DIR=/tmp/uploads
```

## Git Workflow

### Branch Strategy
- **main**: Production-ready code
- **develop**: Integration branch
- **feature/**: Feature branches (feature/document-upload)
- **fix/**: Bug fixes (fix/search-relevance)
- **refactor/**: Code improvements

### Commit Messages
Format: `type(scope): description`

Types:
- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation
- **refactor**: Code refactoring
- **test**: Add tests
- **chore**: Maintenance

Examples:
```
feat(search): implement semantic search with pgvector
fix(upload): handle large file upload timeout
docs(api): add OpenAPI documentation
refactor(processor): extract keyword extraction to service
test(search): add integration tests for search API
```

### Pull Request Requirements
- All tests passing
- Code review approved
- No merge conflicts
- Updated documentation (if needed)

**PR Template**:
```markdown
## Description
[What does this PR do?]

## Changes
- Added X
- Modified Y
- Fixed Z

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests passing
- [ ] Manual testing completed

## Screenshots (if UI changes)
[Add screenshots]

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No console.logs or debug code
```

## Documentation Requirements

### Code Documentation
- **JSDoc comments** for all public functions:
```typescript
/**
 * Generates embeddings for text using Gemini API
 * @param text - The text to embed
 * @param options - Optional configuration
 * @returns Promise resolving to 768-dimensional vector
 * @throws {GeminiAPIError} If API call fails
 */
async function generateEmbedding(
  text: string, 
  options?: EmbeddingOptions
): Promise<number[]> {
  // implementation
}
```

- **Inline comments** for complex logic:
```typescript
// Split paragraph at sentence boundaries to avoid cutting mid-sentence
// Use regex to find sentence endings (., !, ?) followed by space
const sentences = paragraph.match(/[^.!?]+[.!?]+/g) || [];
```

### API Documentation
- **OpenAPI/Swagger** specification
- Include request/response examples
- Document all error codes
- Authentication requirements

### README.md
Must include:
- Project description
- Prerequisites
- Installation steps
- Configuration guide
- Running locally
- Running tests
- Deployment instructions
- API documentation link
- Contributing guidelines

### ARCHITECTURE.md
- System architecture diagram
- Data flow diagrams
- Database schema
- Technology decisions and rationale

## Development Workflow

### Initial Setup
```bash
# 1. Clone repository
git clone <repo-url>
cd markdown-knowledge-base

# 2. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 3. Setup database
docker-compose up -d postgres
npm run db:migrate

# 4. Configure environment
cp .env.example .env
# Edit .env with your API keys

# 5. Start development servers
# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Frontend
cd frontend && npm run dev
```

### Daily Development
```bash
# 1. Pull latest changes
git checkout develop
git pull origin develop

# 2. Create feature branch
git checkout -b feature/my-feature

# 3. Make changes, test locally
npm run test
npm run lint

# 4. Commit and push
git add .
git commit -m "feat(scope): description"
git push origin feature/my-feature

# 5. Create PR to develop branch
```

## Phase Implementation Plan

### Phase 1: Foundation (Week 1)
**Goal**: Setup infrastructure and basic document upload

Tasks:
- [ ] Initialize project structure (frontend + backend)
- [ ] Setup PostgreSQL with pgvector extension
- [ ] Configure TypeScript, ESLint, Prettier
- [ ] Setup testing frameworks
- [ ] Create database schema and migrations
- [ ] Implement basic file upload API
- [ ] Create file validation logic
- [ ] Setup Bull queue for async processing

**Acceptance Criteria**:
- Can upload .md file via API
- File stored in database with metadata
- Queue system working

### Phase 2: Document Processing (Week 2)
**Goal**: Parse and split markdown into notes

Tasks:
- [ ] Implement markdown parser
- [ ] Create text splitting algorithm
- [ ] Extract keywords from notes
- [ ] Generate document summaries with Gemini
- [ ] Store notes in database
- [ ] Handle processing errors and retries
- [ ] Add processing status tracking

**Acceptance Criteria**:
- Uploaded file processed into notes
- Each note has keywords and summary
- Can view processing status

### Phase 3: Vector Embeddings (Week 2-3)
**Goal**: Generate and store embeddings

Tasks:
- [ ] Integrate Gemini API client
- [ ] Implement embedding generation service
- [ ] Batch process embeddings efficiently
- [ ] Store vectors in pgvector
- [ ] Add retry logic for API failures
- [ ] Monitor API usage and costs

**Acceptance Criteria**:
- All notes have embeddings
- Embeddings stored correctly in DB
- API errors handled gracefully

### Phase 4: Search Implementation (Week 3)
**Goal**: Enable semantic search

Tasks:
- [ ] Create search API endpoint
- [ ] Implement vector similarity query
- [ ] Rank and format results
- [ ] Add metadata to results
- [ ] Optimize query performance
- [ ] Add search result caching

**Acceptance Criteria**:
- Can search with natural language
- Results ranked by relevance
- Response time < 500ms

### Phase 5: Frontend Development (Week 4)
**Goal**: Build user interface

Tasks:
- [ ] Create upload interface with drag-drop
- [ ] Build search interface
- [ ] Display search results with highlighting
- [ ] Implement document viewer
- [ ] Add loading states and error handling
- [ ] Make responsive for mobile

**Acceptance Criteria**:
- Can upload files through UI
- Can search and view results
- UI is responsive and intuitive

### Phase 6: Enhancements (Week 5)
**Goal**: Polish and optimize

Tasks:
- [ ] Add search filters (document, date)
- [ ] Implement search history
- [ ] Add document management (delete, re-process)
- [ ] Performance optimization
- [ ] Security hardening
- [ ] Add monitoring and logging

**Acceptance Criteria**:
- All features working smoothly
- Performance targets met
- Security best practices implemented

### Phase 7: Testing & Documentation (Week 6)
**Goal**: Ensure quality and maintainability

Tasks:
- [ ] Write comprehensive tests
- [ ] Achieve 85%+ coverage
- [ ] Complete API documentation
- [ ] Write deployment guide
- [ ] Create user guide
- [ ] Performance testing

**Acceptance Criteria**:
- All tests passing
- Documentation complete
- Ready for production deployment

## Success Metrics

### Functional
- [ ] Successfully processes 100 markdown files
- [ ] Search returns relevant results (user validation)
- [ ] Handles files up to 10MB
- [ ] Supports concurrent uploads

### Performance
- [ ] 95th percentile search latency < 500ms
- [ ] Document processing: 1MB in < 5 seconds
- [ ] Frontend load time < 2 seconds
- [ ] No memory leaks during 24-hour operation

### Quality
- [ ] Test coverage > 85%
- [ ] Zero critical security vulnerabilities
- [ ] All linting rules passing
- [ ] No TypeScript errors

## Monitoring & Logging

### Logging Strategy
- **Levels**: error, warn, info, debug
- **Format**: JSON structured logs
- **Include**: timestamp, level, message, context, request ID
```typescript
logger.info('Document processed', {
  documentId,
  filename,
  notesCount,
  processingTime: endTime - startTime
});
```

### Monitoring
- **Health check endpoint**: GET /health
- **Metrics to track**:
  - API response times
  - Error rates
  - Queue length
  - Database connection pool usage
  - Gemini API call success/failure rates
  - Storage usage

### Alerting (Optional)
- Processing failures > 10% in 5 minutes
- Search latency > 1 second
- API error rate > 5%

## Known Limitations & Future Enhancements

### Current Limitations
- Single language support (configure for Vietnamese or English)
- No user authentication (single-user system)
- No document versioning
- Limited to markdown format

### Future Enhancements
- Multi-language support with language detection
- User authentication and multi-tenancy
- Support for PDF, DOCX formats
- Document versioning and history
- Collaborative features (sharing, annotations)
- Advanced filters (date range, document type)
- Export search results
- Browser extension for quick capture
- Mobile app

## Questions for Claude During Development

When implementing, ask Claude to:
1. "Review the markdown parsing logic - are we handling all edge cases?"
2. "Optimize this vector search query for better performance"
3. "Suggest improvements to the text splitting algorithm"
4. "Review error handling - are we missing any scenarios?"
5. "Is this Gemini API integration following best practices?"
6. "How can we improve the relevance ranking algorithm?"

## References & Resources

### Documentation
- pgvector: https://github.com/pgvector/pgvector
- Gemini API: https://ai.google.dev/docs
- markdown-it: https://github.com/markdown-it/markdown-it

### Example Prompts for Claude

**For document processing:**
```
@claude Implement the markdown parsing and text splitting logic in 
document-processor.service.ts following these requirements:
- Parse markdown preserving headings hierarchy
- Split paragraphs into notes (50-500 words each)
- Extract source metadata (heading, line numbers)
- Handle edge cases (code blocks, lists, tables)
- Add comprehensive tests
Follow the specifications in CLAUDE.md
```

**For search implementation:**
```
@claude Implement semantic search in search.service.ts:
- Generate query embedding via Gemini
- Use pgvector for similarity search
- Rank results by cosine similarity
- Format results with metadata
- Add error handling and logging
- Include integration tests
Reference the data model in CLAUDE.md
```

---

**Note**: This CLAUDE.md is a living document. Update it as the project evolves and requirements change.
