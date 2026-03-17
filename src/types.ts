export interface ApiEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
}

export interface ApiSpec {
  name: string;
  base_url: string;
  endpoints: ApiEndpoint[];
}

export interface ExecutionResult {
  success: boolean;
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface NormalizedResponse {
  source: string;
  data: unknown[];
  normalized_at: string;
}

export type IntegrationOutput = NormalizedResponse[];
