import { AuthenticationError, ForbiddenError, UserInputError } from 'apollo-server-express';
import { ExportService } from '../services/exportService';
import { CatalogService } from '../services/catalogService';
import { RealtimeService } from '../services/realtimeService';
import { ExportRequest } from '../types/export';

interface Context {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export const resolvers = {
  Query: {
    celestialObjects: async (
      _: any,
      { filter, pagination }: any,
      context: Context
    ) => {
      const catalogService = new CatalogService();
      return await catalogService.getCelestialObjects(filter, pagination);
    },

    celestialObject: async (_: any, { id }: { id: string }, context: Context) => {
      const catalogService = new CatalogService();
      return await catalogService.getCelestialObjectById(id);
    },

    realTimePositions: async (
      _: any,
      { objectIds }: { objectIds: string[] },
      context: Context
    ) => {
      const realtimeService = new RealtimeService();
      return await realtimeService.getCurrentPositions(objectIds);
    },

    exportJob: async (_: any, { id }: { id: string }, context: Context) => {
      if (!context.user) {
        throw new AuthenticationError('Authentication required');
      }

      const exportService = new ExportService();
      const job = await exportService.getExportJob(id);
      
      if (!job || job.userId !== context.user.id) {
        return null;
      }

      return {
        ...job,
        downloadUrl: job.status === 'completed' ? `/api/v1/export/${job.id}/download` : null
      };
    },

    userExportJobs: async (
      _: any,
      { pagination }: any,
      context: Context
    ) => {
      if (!context.user) {
        throw new AuthenticationError('Authentication required');
      }

      const exportService = new ExportService();
      const jobs = await exportService.getUserExportJobs(context.user.id);
      
      const offset = pagination?.offset || 0;
      const limit = pagination?.limit || 50;
      
      const paginatedJobs = jobs.slice(offset, offset + limit);
      
      return {
        jobs: paginatedJobs.map(job => ({
          ...job,
          downloadUrl: job.status === 'completed' ? `/api/v1/export/${job.id}/download` : null
        })),
        total: jobs.length,
        hasMore: offset + limit < jobs.length
      };
    },

    searchCelestialObjects: async (
      _: any,
      { query, limit }: { query: string; limit: number },
      context: Context
    ) => {
      const catalogService = new CatalogService();
      return await catalogService.searchCelestialObjects(query, limit);
    },

    catalogStats: async (_: any, __: any, context: Context) => {
      const catalogService = new CatalogService();
      return await catalogService.getCatalogStats();
    }
  },

  Mutation: {
    createExport: async (
      _: any,
      { input }: { input: any },
      context: Context
    ) => {
      if (!context.user) {
        throw new AuthenticationError('Authentication required');
      }

      if (context.user.role !== 'researcher' && context.user.role !== 'admin') {
        throw new ForbiddenError('Researcher role required for data export');
      }

      // Validate input
      if (!input.format || !['CSV', 'JSON', 'XML'].includes(input.format)) {
        throw new UserInputError('Invalid export format');
      }

      if (input.limit && input.limit > 100000) {
        throw new UserInputError('Export limit cannot exceed 100,000 records');
      }

      const exportRequest: ExportRequest = {
        format: input.format.toLowerCase() as 'csv' | 'json' | 'xml',
        filter: input.filter ? {
          objectTypes: input.filter.objectTypes,
          dateRange: input.filter.dateRange,
          coordinates: input.filter.coordinates,
          properties: input.filter.properties
        } : undefined,
        fields: input.fields,
        limit: input.limit,
        userId: context.user.id
      };

      const exportService = new ExportService();
      const job = await exportService.createExportJob(exportRequest);
      
      return {
        ...job,
        downloadUrl: null // Will be available when completed
      };
    }
  },

  Subscription: {
    positionUpdates: {
      subscribe: async (
        _: any,
        { objectIds }: { objectIds: string[] },
        context: Context
      ) => {
        const realtimeService = new RealtimeService();
        return realtimeService.subscribeToPositionUpdates(objectIds);
      }
    },

    exportProgress: {
      subscribe: async (
        _: any,
        { jobId }: { jobId: string },
        context: Context
      ) => {
        if (!context.user) {
          throw new AuthenticationError('Authentication required');
        }

        const exportService = new ExportService();
        return exportService.subscribeToJobProgress(jobId, context.user.id);
      }
    }
  },

  // Custom scalar resolvers
  Date: {
    serialize: (date: Date) => date.toISOString(),
    parseValue: (value: string) => new Date(value),
    parseLiteral: (ast: any) => new Date(ast.value)
  }
};