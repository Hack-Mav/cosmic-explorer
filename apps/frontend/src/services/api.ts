import axios, { AxiosInstance } from 'axios';
import {
  CelestialObject,
  SearchObjectsRequest,
  SearchObjectsResponse,
  GetObjectResponse,
} from '@cosmic-explorer/types';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add auth token interceptor
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  async searchObjects(request: SearchObjectsRequest): Promise<SearchObjectsResponse> {
    const response = await this.client.post<SearchObjectsResponse>('/objects/search', request);
    return response.data;
  }

  async getObject(id: string): Promise<GetObjectResponse> {
    const response = await this.client.get<GetObjectResponse>(`/objects/${id}`);
    return response.data;
  }

  async getAutocomplete(query: string): Promise<CelestialObject[]> {
    const response = await this.client.get<{ data: CelestialObject[] }>('/objects/autocomplete', {
      params: { query, limit: 10 },
    });
    return response.data.data;
  }
}

export const apiService = new ApiService();
