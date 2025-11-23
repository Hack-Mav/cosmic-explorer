// API Configuration
export const API_CONFIG = {
  BASE_URL: process.env.API_BASE_URL || 'http://localhost:3000',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
} as const;

// Database Configuration
export const DB_CONFIG = {
  NEO4J_URI: process.env.NEO4J_URI || 'bolt://localhost:7687',
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  INFLUXDB_URL: process.env.INFLUXDB_URL || 'http://localhost:8086',
} as const;

// Celestial Object Types
export const OBJECT_TYPES = {
  PLANET: 'planet',
  STAR: 'star',
  GALAXY: 'galaxy',
  NEBULA: 'nebula',
  COMET: 'comet',
  ASTEROID: 'asteroid',
  BLACK_HOLE: 'black_hole',
  QUASAR: 'quasar',
  MOON: 'moon',
  DWARF_PLANET: 'dwarf_planet',
} as const;

// User Roles
export const USER_ROLES = {
  GUEST: 'guest',
  REGISTERED: 'registered',
  RESEARCHER: 'researcher',
  ADMIN: 'admin',
} as const;

// Performance Constants
export const PERFORMANCE = {
  MAX_OBJECTS_PER_PAGE: 50,
  WEBSOCKET_HEARTBEAT_INTERVAL: 30000,
  CACHE_TTL: 300, // 5 minutes
  MAX_CONCURRENT_USERS: 10000,
} as const;

// Visualization Constants
export const VISUALIZATION = {
  DEFAULT_FOV: 45,
  MIN_ZOOM: 0.1,
  MAX_ZOOM: 1000000,
  ANIMATION_DURATION: 1000,
  TARGET_FPS: 60,
} as const;