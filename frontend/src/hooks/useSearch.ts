import { useState } from 'react';
import { searchApiService } from '../services/search-api.service';
import { SearchResult } from '@shared/types/search.types';

export function useSearch() {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processingTime, setProcessingTime] = useState<number>(0);

  const search = async (query: string, limit = 20, scoreThreshold = 0.3) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await searchApiService.search({
        query,
        limit,
        scoreThreshold,
      });

      if (response.success && response.data) {
        setResults(response.data.results);
        setProcessingTime(response.data.processingTime);
      }
    } catch (err) {
      setError('Search failed. Please try again.');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const clearResults = () => {
    setResults([]);
    setError(null);
    setProcessingTime(0);
  };

  return {
    results,
    loading,
    error,
    processingTime,
    search,
    clearResults,
  };
}
