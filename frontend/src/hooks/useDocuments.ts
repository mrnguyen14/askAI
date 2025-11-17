import { useState, useEffect } from 'react';
import { documentApiService } from '../services/document-api.service';
import { Document } from '@shared/types/document.types';

export function useDocuments() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const fetchDocuments = async (limit = 50, offset = 0) => {
    setLoading(true);
    setError(null);

    try {
      const response = await documentApiService.getDocuments(limit, offset);
      if (response.success) {
        setDocuments(response.data.documents);
        setTotal(response.data.total);
      }
    } catch (err) {
      setError('Failed to fetch documents');
      console.error('Fetch documents error:', err);
    } finally {
      setLoading(false);
    }
  };

  const uploadDocument = async (file: File, metadata?: Record<string, unknown>) => {
    setLoading(true);
    setError(null);

    try {
      const response = await documentApiService.uploadDocument(file, metadata);
      if (response.success) {
        await fetchDocuments();
        return response.data.documentId;
      }
    } catch (err) {
      setError('Failed to upload document');
      console.error('Upload error:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteDocument = async (id: string) => {
    setLoading(true);
    setError(null);

    try {
      await documentApiService.deleteDocument(id);
      await fetchDocuments();
    } catch (err) {
      setError('Failed to delete document');
      console.error('Delete error:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  return {
    documents,
    loading,
    error,
    total,
    uploadDocument,
    deleteDocument,
    refetch: fetchDocuments,
  };
}
