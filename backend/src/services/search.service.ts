import { NoteModel } from '../models/note.model';
import { DocumentModel } from '../models/document.model';
import { embeddingService } from './embedding.service';
import { SearchResult, SearchQuery } from '../../../shared/types/search.types';
import logger from '../utils/logger';

export class SearchService {
  /**
   * Performs semantic search on notes
   * @param query - Search query parameters
   * @returns Search results with relevance scores
   */
  async search(query: SearchQuery): Promise<SearchResult[]> {
    const startTime = Date.now();

    try {
      logger.info('Executing search', { query: query.query });

      const queryEmbedding = await embeddingService.generateEmbedding(query.query);

      const limit = query.limit || 20;
      const scoreThreshold = query.scoreThreshold || 0.3;

      const notesWithScores = await NoteModel.searchBySimilarity(
        queryEmbedding,
        limit,
        scoreThreshold
      );

      logger.info('Retrieved similar notes', { count: notesWithScores.length });

      const results: SearchResult[] = [];

      for (const noteWithScore of notesWithScores) {
        const document = await DocumentModel.findById(noteWithScore.documentId);

        if (document) {
          const matchedKeywords = this.findMatchedKeywords(
            query.query.toLowerCase(),
            noteWithScore.keywords
          );

          results.push({
            note: {
              id: noteWithScore.id,
              documentId: noteWithScore.documentId,
              content: noteWithScore.content,
              summary: noteWithScore.summary,
              position: noteWithScore.position,
              keywords: noteWithScore.keywords,
              sourceHeading: noteWithScore.sourceHeading,
              sourceLineStart: noteWithScore.sourceLineStart,
              sourceLineEnd: noteWithScore.sourceLineEnd,
              createdAt: noteWithScore.createdAt,
            },
            document: {
              id: document.id,
              filename: document.filename,
              title: document.title,
            },
            relevanceScore: noteWithScore.similarity,
            matchedKeywords,
          });
        }
      }

      results.sort((a, b) => b.relevanceScore - a.relevanceScore);

      const processingTime = Date.now() - startTime;
      logger.info('Search completed', {
        query: query.query,
        results: results.length,
        processingTime,
      });

      return results;
    } catch (error) {
      logger.error('Search failed', { query: query.query, error });
      throw error;
    }
  }

  /**
   * Finds keywords that match the query
   * @param query - Search query (lowercase)
   * @param keywords - Note keywords
   * @returns Matched keywords
   */
  private findMatchedKeywords(query: string, keywords: string[]): string[] {
    return keywords.filter((keyword) => {
      const lowerKeyword = keyword.toLowerCase();
      return query.includes(lowerKeyword) || lowerKeyword.includes(query);
    });
  }

  /**
   * Highlights search terms in content
   * @param content - Content to highlight
   * @param query - Search query
   * @returns Highlighted content
   */
  highlightContent(content: string, query: string): string {
    const words = query.toLowerCase().split(/\s+/);
    let highlighted = content;

    for (const word of words) {
      if (word.length > 2) {
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        highlighted = highlighted.replace(regex, (match) => `**${match}**`);
      }
    }

    return highlighted;
  }
}

export const searchService = new SearchService();
