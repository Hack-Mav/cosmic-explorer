/**
 * Utility functions shared across the Cosmic Explorer Platform
 */

// Coordinate conversion utilities
export const coordinateUtils = {
  degreesToRadians: (degrees: number): number => degrees * (Math.PI / 180),
  radiansToDegrees: (radians: number): number => radians * (180 / Math.PI),
  
  // Convert right ascension and declination to Cartesian coordinates
  sphericalToCartesian: (
    ra: number, 
    dec: number, 
    distance: number = 1
  ): [number, number, number] => {
    const raRad = coordinateUtils.degreesToRadians(ra);
    const decRad = coordinateUtils.degreesToRadians(dec);
    
    const x = distance * Math.cos(decRad) * Math.cos(raRad);
    const y = distance * Math.cos(decRad) * Math.sin(raRad);
    const z = distance * Math.sin(decRad);
    
    return [x, y, z];
  },
};

// Time utilities for astronomical calculations
export const timeUtils = {
  // Convert Julian Date to JavaScript Date
  julianToDate: (julianDate: number): Date => {
    return new Date((julianDate - 2440587.5) * 86400000);
  },
  
  // Convert JavaScript Date to Julian Date
  dateToJulian: (date: Date): number => {
    return (date.getTime() / 86400000) + 2440587.5;
  },
  
  // Format date for astronomical display
  formatAstronomicalDate: (date: Date): string => {
    return date.toISOString().split('T')[0];
  },
};

// Data validation utilities
export const validationUtils = {
  isValidCoordinate: (value: number, type: 'ra' | 'dec'): boolean => {
    if (type === 'ra') {
      return value >= 0 && value < 360;
    }
    return value >= -90 && value <= 90;
  },
  
  isValidDistance: (distance: number): boolean => {
    return distance > 0 && Number.isFinite(distance);
  },
  
  sanitizeString: (input: string): string => {
    return input.trim().replace(/[<>]/g, '');
  },
};

// Performance utilities
export const performanceUtils = {
  debounce: <T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): ((...args: Parameters<T>) => void) => {
    let timeout: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  },
  
  throttle: <T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): ((...args: Parameters<T>) => void) => {
    let inThrottle: boolean;
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  },
};