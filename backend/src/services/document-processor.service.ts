import fs from 'fs/promises';
import { DocumentModel, UpdateDocumentInput } from '../models/document.model';
import { NoteModel, CreateNoteInput } from '../models/note.model';
import { DocumentStatus } from '../../../shared/types/document.types';
import { embeddingService } from './embedding.service';
import { extractKeywords } from './keyword-extractor.service';
import { parseMarkdown, extractMetadata, stripMarkdown } from '../utils/markdown-parser';
import { splitTextIntoChunks } from '../utils/text-splitter';
import logger from '../utils/logger';

export class DocumentProcessorService {
  /**
   * Processes uploaded markdown document
   * @param documentId - ID of document to process
   */
  async processDocument(documentId: string): Promise<void> {
    const startTime = Date.now();

    try {
      logger.info('Starting document processing', { documentId });

      const document = await DocumentModel.findById(documentId);
      if (!document) {
        throw new Error(`Document not found: ${documentId}`);
      }

      await DocumentModel.update(documentId, { status: DocumentStatus.PROCESSING });

      const content = await fs.readFile(document.filepath, 'utf-8');
      const metadata = extractMetadata(content);

      if (metadata.title && !document.title) {
        await DocumentModel.update(documentId, { title: metadata.title });
      }

      const summary = await embeddingService.generateDocumentSummary(content);
      logger.info('Generated document summary', { documentId, summaryLength: summary.length });

      const sections = parseMarkdown(content);
      logger.info('Parsed markdown sections', { documentId, sections: sections.length });

      const notes: CreateNoteInput[] = [];
      let position = 0;

      for (const section of sections) {
        const plainText = stripMarkdown(section.content);
        const chunks = splitTextIntoChunks(plainText);

        for (const chunk of chunks) {
          const keywords = extractKeywords(chunk.content);
          const embedding = await embeddingService.generateEmbedding(chunk.content);

          notes.push({
            documentId,
            content: chunk.content,
            summary,
            position: position++,
            keywords,
            embedding,
            sourceHeading: section.heading,
            sourceLineStart: section.lineStart,
            sourceLineEnd: section.lineEnd,
          });
        }
      }

      logger.info('Processing notes with embeddings', {
        documentId,
        totalNotes: notes.length,
      });

      const batchSize = 10;
      for (let i = 0; i < notes.length; i += batchSize) {
        const batch = notes.slice(i, i + batchSize);
        await NoteModel.createBatch(batch);
        logger.debug(`Saved notes batch ${i / batchSize + 1}`, {
          documentId,
          count: batch.length,
        });
      }

      const update: UpdateDocumentInput = {
        totalNotes: notes.length,
        lastProcessed: new Date(),
        status: DocumentStatus.COMPLETED,
        title: metadata.title || document.title,
      };

      await DocumentModel.update(documentId, update);

      const processingTime = Date.now() - startTime;
      logger.info('Document processing completed', {
        documentId,
        totalNotes: notes.length,
        processingTime,
      });
    } catch (error) {
      logger.error('Document processing failed', { documentId, error });
      await DocumentModel.update(documentId, { status: DocumentStatus.FAILED });
      throw error;
    }
  }

  /**
   * Reprocesses an existing document
   * @param documentId - ID of document to reprocess
   */
  async reprocessDocument(documentId: string): Promise<void> {
    logger.info('Reprocessing document', { documentId });

    await NoteModel.deleteByDocumentId(documentId);

    await this.processDocument(documentId);
  }
}

export const documentProcessorService = new DocumentProcessorService();
