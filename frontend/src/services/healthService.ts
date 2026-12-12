import type { HealthCheckResponse } from '../types';
import { apiClient } from './api';

export async function getHealthStatus(): Promise<HealthCheckResponse> {
  const response = await apiClient.get<HealthCheckResponse>('/health');
  return response.data;
}
