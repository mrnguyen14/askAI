import { appConfig } from '../config/app.config';

export interface TextChunk {
  content: string;
  wordCount: number;
}

/**
 * Splits text into chunks at sentence boundaries
 * @param text - Text to split
 * @param maxWords - Maximum words per chunk (default from config)
 * @param minWords - Minimum words per chunk (default from config)
 * @returns Array of text chunks
 */
export function splitTextIntoChunks(
  text: string,
  maxWords = appConfig.processing.maxNoteLength,
  minWords = appConfig.processing.minNoteLength
): TextChunk[] {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const chunks: TextChunk[] = [];
  let currentChunk: string[] = [];
  let currentWordCount = 0;

  for (const sentence of sentences) {
    const sentenceWords = sentence.trim().split(/\s+/).length;

    if (currentWordCount + sentenceWords > maxWords && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.join(' ').trim(),
        wordCount: currentWordCount,
      });
      currentChunk = [];
      currentWordCount = 0;
    }

    currentChunk.push(sentence.trim());
    currentWordCount += sentenceWords;
  }

  if (currentChunk.length > 0) {
    chunks.push({
      content: currentChunk.join(' ').trim(),
      wordCount: currentWordCount,
    });
  }

  return chunks.filter((chunk) => chunk.wordCount >= minWords);
}

/**
 * Counts words in text
 * @param text - Text to count
 * @returns Word count
 */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).length;
}

/**
 * Splits long paragraph into multiple chunks at sentence boundaries
 * @param paragraph - Paragraph to split
 * @param maxWords - Maximum words per chunk
 * @returns Array of paragraph chunks
 */
export function splitParagraph(paragraph: string, maxWords = 500): string[] {
  const wordCount = countWords(paragraph);

  if (wordCount <= maxWords) {
    return [paragraph];
  }

  const chunks = splitTextIntoChunks(paragraph, maxWords);
  return chunks.map((c) => c.content);
}
