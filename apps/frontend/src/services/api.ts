import axios, { AxiosInstance } from 'axios';
import {
  CelestialObject,
  SearchObjectsRequest,
  SearchObjectsResponse,
  GetObjectResponse,
  LoginRequest,
  RegisterRequest,
  AuthTokens,
  User,
  ApiResponse,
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

    // Add response interceptor for token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          
          try {
            const refreshToken = localStorage.getItem('refresh_token');
            if (refreshToken) {
              const response = await this.refreshToken(refreshToken);
              localStorage.setItem('auth_token', response.accessToken);
              localStorage.setItem('refresh_token', response.refreshToken);
              
              originalRequest.headers.Authorization = `Bearer ${response.accessToken}`;
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('refresh_token');
            window.location.href = '/login';
          }
        }
        
        return Promise.reject(error);
      }
    );
  }

  // Authentication methods
  async login(credentials: LoginRequest): Promise<ApiResponse<{ user: User; tokens: AuthTokens }>> {
    const response = await this.client.post<ApiResponse<{ user: User; tokens: AuthTokens }>>(
      '/auth/login',
      credentials
    );
    return response.data;
  }

  async register(data: RegisterRequest): Promise<ApiResponse<{ user: User; tokens: AuthTokens }>> {
    const response = await this.client.post<ApiResponse<{ user: User; tokens: AuthTokens }>>(
      '/auth/register',
      data
    );
    return response.data;
  }

  async logout(): Promise<void> {
    await this.client.post('/auth/logout');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('refresh_token');
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    const response = await this.client.post<ApiResponse<AuthTokens>>('/auth/refresh', {
      refreshToken,
    });
    return response.data.data;
  }

  async requestPasswordReset(email: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.client.post<ApiResponse<{ message: string }>>(
      '/auth/password-reset/request',
      { email }
    );
    return response.data;
  }

  async resetPassword(token: string, newPassword: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.client.post<ApiResponse<{ message: string }>>(
      '/auth/password-reset/confirm',
      { token, newPassword }
    );
    return response.data;
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    const response = await this.client.get<ApiResponse<User>>('/auth/me');
    return response.data;
  }

  // User profile methods
  async updateProfile(userId: string, data: Partial<User>): Promise<ApiResponse<User>> {
    const response = await this.client.patch<ApiResponse<User>>(`/users/${userId}/profile`, data);
    return response.data;
  }

  async updatePreferences(userId: string, preferences: any): Promise<ApiResponse<User>> {
    const response = await this.client.patch<ApiResponse<User>>(
      `/users/${userId}/preferences`,
      preferences
    );
    return response.data;
  }

  // Celestial object methods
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

  // Observation methods
  async getUserObservations(userId: string): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>(`/users/${userId}/observations`);
    return response.data;
  }

  async getObservation(observationId: string): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse<any>>(`/observations/${observationId}`);
    return response.data;
  }

  async saveObservation(data: any): Promise<ApiResponse<any>> {
    const response = await this.client.post<ApiResponse<any>>('/observations', data);
    return response.data;
  }

  async updateObservation(observationId: string, data: any): Promise<ApiResponse<any>> {
    const response = await this.client.patch<ApiResponse<any>>(`/observations/${observationId}`, data);
    return response.data;
  }

  async deleteObservation(observationId: string): Promise<ApiResponse<void>> {
    const response = await this.client.delete<ApiResponse<void>>(`/observations/${observationId}`);
    return response.data;
  }

  // Tour methods
  async getUserTours(userId: string): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>(`/users/${userId}/tours`);
    return response.data;
  }

  async getTour(tourId: string): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse<any>>(`/tours/${tourId}`);
    return response.data;
  }

  async createTour(data: any): Promise<ApiResponse<any>> {
    const response = await this.client.post<ApiResponse<any>>('/tours', data);
    return response.data;
  }

  async updateTour(tourId: string, data: any): Promise<ApiResponse<any>> {
    const response = await this.client.patch<ApiResponse<any>>(`/tours/${tourId}`, data);
    return response.data;
  }

  async deleteTour(tourId: string): Promise<ApiResponse<void>> {
    const response = await this.client.delete<ApiResponse<void>>(`/tours/${tourId}`);
    return response.data;
  }

  async shareTour(tourId: string): Promise<ApiResponse<{ shareUrl: string }>> {
    const response = await this.client.post<ApiResponse<{ shareUrl: string }>>(`/tours/${tourId}/share`);
    return response.data;
  }

  async shareObservation(observationId: string): Promise<ApiResponse<{ shareUrl: string }>> {
    const response = await this.client.post<ApiResponse<{ shareUrl: string }>>(`/observations/${observationId}/share`);
    return response.data;
  }
}

export const apiService = new ApiService();
