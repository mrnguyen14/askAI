import natural from 'natural';
import logger from '../utils/logger';

const TfIdf = natural.TfIdf;

/**
 * Extracts keywords from text using TF-IDF algorithm
 * @param text - Text to analyze
 * @param maxKeywords - Maximum number of keywords to extract
 * @returns Array of keywords
 */
export function extractKeywords(text: string, maxKeywords = 7): string[] {
  try {
    const tfidf = new TfIdf();
    tfidf.addDocument(text);

    const keywords: Array<{ term: string; score: number }> = [];

    tfidf.listTerms(0).forEach((item) => {
      if (item.term.length > 2 && !/^\d+$/.test(item.term)) {
        keywords.push({ term: item.term, score: item.tfidf });
      }
    });

    keywords.sort((a, b) => b.score - a.score);

    const result = keywords.slice(0, maxKeywords).map((k) => k.term);

    logger.debug('Extracted keywords', { count: result.length, text: text.slice(0, 100) });

    return result;
  } catch (error) {
    logger.error('Failed to extract keywords', { error });
    return [];
  }
}

/**
 * Extracts noun phrases from text
 * @param text - Text to analyze
 * @returns Array of noun phrases
 */
export function extractNounPhrases(text: string): string[] {
  try {
    const tokenizer = new natural.WordTokenizer();
    const words = tokenizer.tokenize(text.toLowerCase());

    const stopWords = new Set([
      'the',
      'a',
      'an',
      'and',
      'or',
      'but',
      'in',
      'on',
      'at',
      'to',
      'for',
      'of',
      'with',
      'by',
      'from',
      'as',
      'is',
      'was',
      'are',
      'were',
      'been',
      'be',
      'have',
      'has',
      'had',
      'do',
      'does',
      'did',
      'will',
      'would',
      'should',
      'could',
      'may',
      'might',
      'must',
      'can',
      'this',
      'that',
      'these',
      'those',
    ]);

    const phrases = words
      .filter((word) => word.length > 2 && !stopWords.has(word) && !/^\d+$/.test(word))
      .slice(0, 10);

    return phrases;
  } catch (error) {
    logger.error('Failed to extract noun phrases', { error });
    return [];
  }
}
