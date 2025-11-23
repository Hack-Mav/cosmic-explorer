export type ExportFormat = 'csv' | 'json' | 'xml';

export interface ExportRequest {
  format: ExportFormat;
  filter?: {
    objectTypes?: string[];
    dateRange?: {
      start: Date;
      end: Date;
    };
    coordinates?: {
      minRa?: number;
      maxRa?: number;
      minDec?: number;
      maxDec?: number;
    };
    properties?: {
      minMass?: number;
      maxMass?: number;
      minRadius?: number;
      maxRadius?: number;
    };
  };
  fields?: string[];
  limit?: number;
  userId: string;
}

export interface ExportJob {
  id: string;
  userId: string;
  format: ExportFormat;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  totalRecords?: number;
  processedRecords?: number;
  filePath?: string;
  fileSize?: number;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
  expiresAt: Date;
}

export interface ExportMetrics {
  totalExports: number;
  exportsByFormat: Record<ExportFormat, number>;
  exportsByStatus: Record<string, number>;
  averageProcessingTime: number;
  totalDataExported: number;
}

export interface BatchProcessingConfig {
  batchSize: number;
  maxConcurrentBatches: number;
  retryAttempts: number;
  retryDelay: number;
}