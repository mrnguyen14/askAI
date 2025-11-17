import { FileText } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <FileText className="w-8 h-8 text-primary-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Markdown Knowledge Base
              </h1>
              <p className="text-sm text-gray-500">Semantic search powered by AI</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
