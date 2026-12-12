export interface ValidationErrorItem {
  loc?: Array<string | number>;
  msg: string;
  type?: string;
}

export interface ApiErrorResponse {
  detail: string | ValidationErrorItem[];
}

export interface HealthCheckResponse {
  status: string;
  service: string;
  environment: string;
  timestamp: string;
}

export type * from './auth';
export type * from './event';
export type * from './booking';
