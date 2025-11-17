import { apiService } from './api.service';
import { Document } from '@shared/types/document.types';

export interface DocumentsResponse {
  success: boolean;
  data: {
    documents: Document[];
    total: number;
    limit: number;
    offset: number;
  };
}

export interface DocumentResponse {
  success: boolean;
  data: Document;
}

export interface UploadResponse {
  success: boolean;
  data: {
    documentId: string;
    filename: string;
    status: string;
    message?: string;
  };
}

export const documentApiService = {
  async uploadDocument(file: File, metadata?: Record<string, unknown>): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    if (metadata) {
      formData.append('metadata', JSON.stringify(metadata));
    }

    const response = await apiService.postFormData<UploadResponse>(
      '/documents/upload',
      formData
    );
    return response.data;
  },

  async getDocuments(limit = 50, offset = 0): Promise<DocumentsResponse> {
    const response = await apiService.get<DocumentsResponse>('/documents', { limit, offset });
    return response.data;
  },

  async getDocument(id: string): Promise<DocumentResponse> {
    const response = await apiService.get<DocumentResponse>(`/documents/${id}`);
    return response.data;
  },

  async deleteDocument(id: string): Promise<{ success: boolean }> {
    const response = await apiService.delete<{ success: boolean }>(`/documents/${id}`);
    return response.data;
  },
};
