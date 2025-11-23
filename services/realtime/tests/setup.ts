// Jest setup file for test configuration
import { jest } from '@jest/globals';

// Mock Redis for testing
jest.mock('../src/config/redis', () => ({
  RedisManager: jest.fn().mockImplementation(() => ({
    connect: jest.fn().mockResolvedValue(undefined),
    disconnect: jest.fn().mockResolvedValue(undefined),
    set: jest.fn().mockResolvedValue(undefined),
    get: jest.fn().mockResolvedValue(null),
    del: jest.fn().mockResolvedValue(undefined),
    exists: jest.fn().mockResolvedValue(false),
    keys: jest.fn().mockResolvedValue([]),
    increment: jest.fn().mockResolvedValue(1),
    expire: jest.fn().mockResolvedValue(undefined),
    getClient: jest.fn().mockReturnValue({
      multi: jest.fn().mockReturnValue({
        setEx: jest.fn(),
        exec: jest.fn().mockResolvedValue([])
      }),
      del: jest.fn().mockResolvedValue(1)
    })
  }))
}));

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
};

// Set test timeout
jest.setTimeout(30000);
