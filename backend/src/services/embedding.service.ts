import { GoogleGenerativeAI } from '@google/generative-ai';
import { geminiConfig } from '../config/gemini.config';
import { appConfig } from '../config/app.config';
import logger from '../utils/logger';

export class EmbeddingService {
  private genAI: GoogleGenerativeAI;

  constructor() {
    this.genAI = new GoogleGenerativeAI(geminiConfig.apiKey);
  }

  /**
   * Generates embedding for a single text
   * @param text - Text to embed
   * @returns Promise resolving to 768-dimensional vector
   * @throws {Error} If API call fails
   */
  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const model = this.genAI.getGenerativeModel({ model: geminiConfig.embeddingModel });
      const result = await model.embedContent(text);
      const embedding = result.embedding;

      if (!embedding.values || embedding.values.length !== geminiConfig.embeddingDimension) {
        throw new Error(
          `Invalid embedding dimension: expected ${geminiConfig.embeddingDimension}, got ${
            embedding.values?.length || 0
          }`
        );
      }

      logger.debug('Generated embedding', {
        textLength: text.length,
        dimension: embedding.values.length,
      });

      return embedding.values;
    } catch (error) {
      logger.error('Failed to generate embedding', { error, textLength: text.length });
      throw new Error(`Embedding generation failed: ${(error as Error).message}`);
    }
  }

  /**
   * Generates embeddings for multiple texts in batch
   * @param texts - Array of texts to embed
   * @param batchSize - Number of texts to process per batch
   * @returns Promise resolving to array of embeddings
   */
  async generateBatchEmbeddings(
    texts: string[],
    batchSize = appConfig.processing.batchSize
  ): Promise<number[][]> {
    const embeddings: number[][] = [];
    const batches = this.createBatches(texts, batchSize);

    logger.info('Generating batch embeddings', {
      totalTexts: texts.length,
      batches: batches.length,
      batchSize,
    });

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      logger.debug(`Processing batch ${i + 1}/${batches.length}`, { size: batch.length });

      const batchEmbeddings = await Promise.all(
        batch.map((text) => this.generateEmbedding(text))
      );

      embeddings.push(...batchEmbeddings);

      if (i < batches.length - 1) {
        await this.delay(100);
      }
    }

    logger.info('Batch embeddings generated', { total: embeddings.length });
    return embeddings;
  }

  /**
   * Generates summary for document using Gemini
   * @param fullText - Full document text
   * @returns Promise resolving to summary text
   */
  async generateDocumentSummary(fullText: string): Promise<string> {
    try {
      const model = this.genAI.getGenerativeModel({ model: geminiConfig.model });

      const prompt = `Summarize the following document in 2-3 concise sentences.
Focus on the main topic and key points:

${fullText.slice(0, 10000)}`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const summary = response.text();

      logger.debug('Generated document summary', {
        textLength: fullText.length,
        summaryLength: summary.length,
      });

      return summary.trim();
    } catch (error) {
      logger.error('Failed to generate summary', { error });
      return 'Summary generation failed';
    }
  }

  /**
   * Extracts keywords from text using Gemini
   * @param text - Text to analyze
   * @returns Promise resolving to array of keywords
   */
  async extractKeywords(text: string): Promise<string[]> {
    try {
      const model = this.genAI.getGenerativeModel({ model: geminiConfig.model });

      const prompt = `Extract 5-7 key technical terms or concepts from this text.
Return only the keywords, comma-separated:

${text.slice(0, 2000)}`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const keywords = response
        .text()
        .split(',')
        .map((k) => k.trim())
        .filter((k) => k.length > 0)
        .slice(0, 7);

      logger.debug('Extracted keywords', { count: keywords.length });
      return keywords;
    } catch (error) {
      logger.error('Failed to extract keywords', { error });
      return [];
    }
  }

  /**
   * Creates batches from array
   * @param items - Array to batch
   * @param size - Batch size
   * @returns Array of batches
   */
  private createBatches<T>(items: T[], size: number): T[][] {
    const batches: T[][] = [];
    for (let i = 0; i < items.length; i += size) {
      batches.push(items.slice(i, i + size));
    }
    return batches;
  }

  /**
   * Delays execution
   * @param ms - Milliseconds to delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const embeddingService = new EmbeddingService();
