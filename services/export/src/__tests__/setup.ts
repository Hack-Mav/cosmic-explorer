import { DatabaseConfig } from '../config/database';

// Mock Redis and Neo4j for testing
jest.mock('../config/database', () => ({
  DatabaseConfig: {
    initializeNeo4j: jest.fn(),
    initializeRedis: jest.fn(),
    getNeo4jSession: jest.fn(() => ({
      run: jest.fn(),
      close: jest.fn()
    })),
    getRedisClient: jest.fn(() => ({
      get: jest.fn(),
      set: jest.fn(),
      setEx: jest.fn(),
      incr: jest.fn(),
      keys: jest.fn(),
      multi: jest.fn(() => ({
        incr: jest.fn(),
        expire: jest.fn(),
        zadd: jest.fn(),
        incrby: jest.fn(),
        exec: jest.fn()
      }))
    })),
    closeConnections: jest.fn()
  }
}));

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.EXPORT_STORAGE_PATH = './test-exports';
process.env.MAX_EXPORT_SIZE_MB = '10';

beforeAll(async () => {
  // Setup test environment
});

afterAll(async () => {
  // Cleanup test environment
});

beforeEach(() => {
  // Reset mocks before each test
  jest.clearAllMocks();
});