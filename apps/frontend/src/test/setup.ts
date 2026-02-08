import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Cleanup after each test
afterEach(() => {
  cleanup();
  localStorageMock.clear();
});

// Mock Cesium
vi.mock('cesium', () => ({
  Ion: {
    defaultAccessToken: '',
  },
  Viewer: vi.fn(() => ({
    scene: {
      globe: {
        enableLighting: false,
        depthTestAgainstTerrain: false,
      },
      canvas: document.createElement('canvas'),
      pick: vi.fn(),
    },
    camera: {
      setView: vi.fn(),
      changed: {
        addEventListener: vi.fn(),
      },
      positionCartographic: {
        longitude: 0,
        latitude: 0,
        height: 0,
      },
      heading: 0,
      pitch: 0,
      roll: 0,
      getMagnitude: vi.fn(() => 1000000),
    },
    entities: {
      add: vi.fn(),
      values: [],
    },
    destroy: vi.fn(),
  })),
  Cartesian3: {
    fromDegrees: vi.fn(() => ({ x: 0, y: 0, z: 0 })),
  },
  Math: {
    toRadians: vi.fn((deg: number) => (deg * Math.PI) / 180),
    toDegrees: vi.fn((rad: number) => (rad * 180) / Math.PI),
  },
  Color: {
    LIGHTGRAY: { r: 0.8, g: 0.8, b: 0.8, a: 1 },
    WHITE: { r: 1, g: 1, b: 1, a: 1 },
    BLACK: { r: 0, g: 0, b: 0, a: 1, withAlpha: vi.fn(() => ({ r: 0, g: 0, b: 0, a: 0.7 })) },
    CYAN: { r: 0, g: 1, b: 1, a: 1 },
  },
  ScreenSpaceEventHandler: vi.fn(() => ({
    setInputAction: vi.fn(),
  })),
  ScreenSpaceEventType: {
    LEFT_CLICK: 0,
  },
  defined: vi.fn((value: any) => value !== undefined && value !== null),
}));
