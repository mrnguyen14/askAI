import { useState } from 'react';
import { SearchBar } from '../components/search/SearchBar';
import { SearchResults } from '../components/search/SearchResults';
import { DocumentUpload } from '../components/documents/DocumentUpload';
import { DocumentList } from '../components/documents/DocumentList';
import { useSearch } from '../hooks/useSearch';
import { useDocuments } from '../hooks/useDocuments';

export function HomePage() {
  const [activeTab, setActiveTab] = useState<'search' | 'documents'>('search');
  const {
    results,
    loading: searchLoading,
    error: searchError,
    processingTime,
    search,
  } = useSearch();

  const {
    documents,
    loading: documentsLoading,
    error: documentsError,
    uploadDocument,
    deleteDocument,
  } = useDocuments();

  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    search(query);
  };

  const handleUpload = async (file: File) => {
    await uploadDocument(file);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      await deleteDocument(id);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex space-x-4 border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab('search')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'search'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Search
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'documents'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Documents ({documents.length})
          </button>
        </div>

        {activeTab === 'search' ? (
          <div className="space-y-6">
            <SearchBar onSearch={handleSearch} loading={searchLoading} />
            <SearchResults
              results={results}
              query={searchQuery}
              processingTime={processingTime}
              loading={searchLoading}
              error={searchError}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <DocumentUpload onUpload={handleUpload} loading={documentsLoading} />
            {documentsError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-700">{documentsError}</p>
              </div>
            )}
            <DocumentList
              documents={documents}
              onDelete={handleDelete}
              loading={documentsLoading}
            />
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">How to use</h3>
        <ul className="text-blue-800 space-y-2 text-sm">
          <li>1. Upload your markdown (.md) files using the Documents tab</li>
          <li>2. Wait for processing to complete (AI will analyze and index the content)</li>
          <li>3. Use the Search tab to find relevant information using natural language</li>
          <li>4. Results are ranked by semantic similarity to your query</li>
        </ul>
      </div>
    </div>
  );
}
