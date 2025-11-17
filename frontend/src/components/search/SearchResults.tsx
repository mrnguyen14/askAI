import { SearchResult } from '@shared/types/search.types';
import { ResultCard } from './ResultCard';
import { AlertCircle, Search } from 'lucide-react';

interface SearchResultsProps {
  results: SearchResult[];
  query: string;
  processingTime?: number;
  loading?: boolean;
  error?: string | null;
}

export function SearchResults({
  results,
  query,
  processingTime,
  loading,
  error,
}: SearchResultsProps) {
  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-start space-x-3">
        <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold text-red-900 mb-1">Search Error</h3>
          <p className="text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  if (!query.trim()) {
    return (
      <div className="text-center py-12">
        <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-600 mb-2">
          Start searching
        </h3>
        <p className="text-gray-500">
          Enter a query to search through your markdown documents
        </p>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-12">
        <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-600 mb-2">
          No results found
        </h3>
        <p className="text-gray-500">
          Try adjusting your search query or upload more documents
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>
          Found <strong>{results.length}</strong> result{results.length !== 1 ? 's' : ''}
        </span>
        {processingTime !== undefined && (
          <span>Search took {processingTime}ms</span>
        )}
      </div>

      <div className="space-y-4">
        {results.map((result, index) => (
          <ResultCard key={result.note.id || index} result={result} query={query} />
        ))}
      </div>
    </div>
  );
}
