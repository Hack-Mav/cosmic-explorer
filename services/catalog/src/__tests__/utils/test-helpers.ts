import { CelestialObject } from '@cosmic-explorer/types';

export const createTestCelestialObject = (
  overrides?: Partial<Omit<CelestialObject, 'id' | 'lastUpdated'>>
): Omit<CelestialObject, 'id' | 'lastUpdated'> => {
  const defaultObject: Omit<CelestialObject, 'id' | 'lastUpdated'> = {
    name: 'Test Object',
    alternativeNames: ['Test Alternative'],
    type: 'star',
    classification: 'Test Classification',
    coordinates: {
      rightAscension: 12.345,
      declination: 45.678,
      distance: 100.5
    },
    physicalProperties: {
      mass: 1.989e30,
      radius: 696340,
      density: 1408,
      gravity: 274,
      temperature: 5778,
      rotationPeriod: 25.05
    },
    discoveryInfo: {
      discoveredBy: 'Test Observer',
      discoveryDate: new Date('2023-01-01'),
      relatedMissions: ['Test Mission']
    },
    visualizationData: {
      thumbnailUrl: 'https://example.com/test.jpg',
      textureUrls: ['https://example.com/texture.jpg'],
      color: '#FFFF00'
    }
  };

  return { ...defaultObject, ...overrides };
};

export const createTestNEOData = () => ({
  id: '123456789',
  name: 'Test NEO',
  name_limited: 'Test NEO (2023)',
  is_potentially_hazardous_asteroid: false,
  estimated_diameter: {
    kilometers: {
      estimated_diameter_min: 0.5,
      estimated_diameter_max: 1.5
    }
  },
  close_approach_data: [
    {
      miss_distance: {
        astronomical: '0.1',
        lunar: '38.4',
        kilometers: '14959787.1',
        miles: '9295580.7'
      },
      relative_velocity: {
        kilometers_per_second: '25.5',
        kilometers_per_hour: '91800',
        miles_per_hour: '57000'
      },
      orbiting_body: 'Earth',
      approach_date: '2023-12-01',
      epoch_date_close_approach: 1701427200000
    }
  ],
  orbital_data: {
    orbit_id: '123',
    orbit_determination_date: '2023-11-01 12:34:56',
    first_observation_date: '2023-10-01',
    last_observation_date: '2023-11-01',
    minimum_orbit_intersection: '0.01',
    jupiter_tisserand_invariant: '3.5',
    epoch_osculation: '2459000.5',
    eccentricity: '0.5',
    semi_major_axis: '2.5',
    inclination: '10.5',
    ascending_node_longitude: '100.5',
    perihelion_argument: '200.5',
    perihelion_distance: '1.25',
    aphelion_distance: '3.75',
    perihelion_time: '2459100.5',
    orbital_period: '1000.5',
    orbital_period_type: 'Years',
    classification: 'Amor',
    equinox: 'J2000'
  }
});

export const waitFor = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const generateRandomId = (): string => {
  return Math.random().toString(36).substring(2, 15);
};

export const createMultipleTestObjects = (
  count: number,
  baseOverrides?: Partial<Omit<CelestialObject, 'id' | 'lastUpdated'>>
): Omit<CelestialObject, 'id' | 'lastUpdated'>[] => {
  const objects: Omit<CelestialObject, 'id' | 'lastUpdated'>[] = [];
  
  for (let i = 0; i < count; i++) {
    objects.push(createTestCelestialObject({
      name: `Test Object ${i}`,
      alternativeNames: [`Test Alternative ${i}`],
      coordinates: {
        rightAscension: Math.random() * 360,
        declination: (Math.random() - 0.5) * 180,
        distance: Math.random() * 1000
      },
      ...baseOverrides
    }));
  }
  
  return objects;
};
