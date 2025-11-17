import { apiService } from './api.service';
import { SearchResponse, SearchQuery } from '@shared/types/search.types';

export const searchApiService = {
  async search(query: SearchQuery): Promise<SearchResponse> {
    const response = await apiService.post<SearchResponse>('/search', query);
    return response.data;
  },
};
