import { FileText, Hash, MapPin } from 'lucide-react';
import { SearchResult } from '@shared/types/search.types';

interface ResultCardProps {
  result: SearchResult;
  query: string;
}

export function ResultCard({ result }: ResultCardProps) {
  const { note, document, relevanceScore, matchedKeywords } = result;

  const formatScore = (score: number) => {
    return Math.round(score * 100);
  };

  return (
    <div className="card hover:border-primary-300 border border-transparent transition-all">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-2">
          <FileText className="w-5 h-5 text-primary-600" />
          <h3 className="font-semibold text-gray-900">
            {document.title || document.filename}
          </h3>
        </div>
        <div className="flex items-center space-x-2">
          <div className="bg-primary-100 text-primary-700 px-3 py-1 rounded-full text-sm font-medium">
            {formatScore(relevanceScore)}% match
          </div>
        </div>
      </div>

      {note.summary && (
        <div className="mb-3 text-sm text-gray-600 italic border-l-4 border-primary-200 pl-3">
          {note.summary}
        </div>
      )}

      <div className="mb-3">
        <p className="text-gray-800 leading-relaxed">{note.content}</p>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 pt-3 border-t border-gray-100">
        {note.sourceHeading && (
          <div className="flex items-center space-x-1">
            <MapPin className="w-4 h-4" />
            <span>{note.sourceHeading}</span>
          </div>
        )}

        {note.sourceLineStart && note.sourceLineEnd && (
          <div className="flex items-center space-x-1">
            <span>Lines {note.sourceLineStart}-{note.sourceLineEnd}</span>
          </div>
        )}

        {matchedKeywords.length > 0 && (
          <div className="flex items-center space-x-2">
            <Hash className="w-4 h-4" />
            <div className="flex flex-wrap gap-1">
              {matchedKeywords.slice(0, 5).map((keyword, idx) => (
                <span
                  key={idx}
                  className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs"
                >
                  {keyword}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
