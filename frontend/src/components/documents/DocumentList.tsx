import { FileText, Trash2, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Document, DocumentStatus } from '@shared/types/document.types';

interface DocumentListProps {
  documents: Document[];
  onDelete?: (id: string) => void;
  loading?: boolean;
}

export function DocumentList({ documents, onDelete, loading }: DocumentListProps) {
  const getStatusIcon = (status: DocumentStatus) => {
    switch (status) {
      case DocumentStatus.COMPLETED:
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case DocumentStatus.PROCESSING:
        return <Clock className="w-4 h-4 text-yellow-600 animate-pulse" />;
      case DocumentStatus.FAILED:
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusText = (status: DocumentStatus) => {
    switch (status) {
      case DocumentStatus.COMPLETED:
        return 'Completed';
      case DocumentStatus.PROCESSING:
        return 'Processing...';
      case DocumentStatus.FAILED:
        return 'Failed';
      default:
        return 'Pending';
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (documents.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg shadow">
        <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-600 mb-2">No documents yet</h3>
        <p className="text-gray-500">Upload your first markdown file to get started</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">
          Documents ({documents.length})
        </h2>
      </div>

      <div className="divide-y divide-gray-200">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="px-6 py-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-3 mb-2">
                  <FileText className="w-5 h-5 text-primary-600 flex-shrink-0" />
                  <h3 className="text-sm font-medium text-gray-900 truncate">
                    {doc.title || doc.filename}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                  <div className="flex items-center space-x-1">
                    {getStatusIcon(doc.status)}
                    <span>{getStatusText(doc.status)}</span>
                  </div>

                  {doc.totalNotes > 0 && (
                    <span>{doc.totalNotes} notes</span>
                  )}

                  <span>{formatDate(doc.uploadDate)}</span>
                </div>
              </div>

              {onDelete && (
                <button
                  onClick={() => onDelete(doc.id)}
                  disabled={loading}
                  className="ml-4 p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
                  title="Delete document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
