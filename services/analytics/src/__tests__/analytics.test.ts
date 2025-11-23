import { PhysicalAnalysisService, PHYSICAL_CONSTANTS } from '../services/physicalAnalysisService';
import { OrbitalMechanicsService, ORBITAL_CONSTANTS, OrbitalElements } from '../services/orbitalMechanicsService';
import { DataOverlayService } from '../services/dataOverlayService';
import { CelestialObject } from '@cosmic-explorer/types';

describe('Analytics Service', () => {
  describe('PhysicalAnalysisService', () => {
    const service = new PhysicalAnalysisService();

    describe('Mass Analysis', () => {
      test('should calculate mass analysis for Earth correctly', () => {
        const earthMass = 5.972e24; // kg
        const analysis = service.analyzeMass(earthMass);
        
        expect(analysis.value).toBe(earthMass);
        expect(analysis.earthMasses).toBeCloseTo(1, 2);
        expect(analysis.solarMasses).toBeCloseTo(3.003e-6, 8);
        expect(analysis.classification).toBe('light');
      });

      test('should classify solar mass correctly', () => {
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        const analysis = service.analyzeMass(solarMass);
        
        expect(analysis.solarMasses).toBeCloseTo(1, 2);
        expect(analysis.classification).toBe('moderate');
      });

      test('should classify super-massive objects', () => {
        const superMassiveMass = 200 * PHYSICAL_CONSTANTS.SOLAR_MASS;
        const analysis = service.analyzeMass(superMassiveMass);
        
        expect(analysis.classification).toBe('super-massive');
      });

      test('should classify ultra-light objects', () => {
        const asteroidMass = 0.01 * PHYSICAL_CONSTANTS.EARTH_MASS;
        const analysis = service.analyzeMass(asteroidMass);
        
        expect(analysis.classification).toBe('ultra-light');
      });
    });

    describe('Density Analysis', () => {
      test('should calculate density for Earth correctly', () => {
        const earthMass = 5.972e24; // kg
        const earthRadius = 6371; // km
        const analysis = service.analyzeDensity(earthMass, earthRadius);
        
        expect(analysis.value).toBeCloseTo(5513, 0); // Earth's density ~5513 kg/m³
        expect(analysis.waterRatio).toBeCloseTo(5.513, 2);
        expect(analysis.classification).toBe('rocky');
      });

      test('should classify gas giant density', () => {
        const jupiterMass = 1.898e27; // kg
        const jupiterRadius = 69911; // km
        const analysis = service.analyzeDensity(jupiterMass, jupiterRadius);
        
        expect(analysis.classification).toBe('gas-giant');
        expect(analysis.value).toBeLessThan(2000);
      });

      test('should classify metallic density', () => {
        const ironMass = 3e22; // kg (adjusted mass for metallic range)
        const ironRadius = 1000; // km
        const analysis = service.analyzeDensity(ironMass, ironRadius);
        
        expect(analysis.classification).toBe('metallic');
        expect(analysis.value).toBeGreaterThan(6000);
        expect(analysis.value).toBeLessThan(15000);
      });
    });

    describe('Gravity Analysis', () => {
      test('should calculate surface gravity for Earth correctly', () => {
        const earthMass = 5.972e24; // kg
        const earthRadius = 6371; // km
        const analysis = service.analyzeGravity(earthMass, earthRadius);
        
        expect(analysis.surfaceGravity).toBeCloseTo(9.81, 1);
        expect(analysis.earthGravityRatio).toBeCloseTo(1, 1);
        expect(analysis.classification).toBe('earth-like');
      });

      test('should classify micro gravity', () => {
        const asteroidMass = 1e15; // kg
        const asteroidRadius = 1; // km
        const analysis = service.analyzeGravity(asteroidMass, asteroidRadius);
        
        expect(analysis.classification).toBe('micro');
        expect(analysis.earthGravityRatio).toBeLessThan(0.1);
      });

      test('should classify extreme gravity', () => {
        const neutronStarMass = 2.8e30; // kg
        const neutronStarRadius = 12; // km
        const analysis = service.analyzeGravity(neutronStarMass, neutronStarRadius);
        
        expect(analysis.classification).toBe('extreme');
        expect(analysis.earthGravityRatio).toBeGreaterThan(10);
      });
    });

    describe('Temperature Analysis', () => {
      test('should analyze room temperature correctly', () => {
        const roomTemp = 293; // K (20°C)
        const analysis = service.analyzeTemperature(roomTemp);
        
        expect(analysis.value).toBe(roomTemp);
        expect(analysis.celsius).toBeCloseTo(20, 0);
        expect(analysis.fahrenheit).toBeCloseTo(68, 0);
        expect(analysis.classification).toBe('temperate');
        expect(analysis.habitabilityScore).toBeGreaterThan(0.5);
      });

      test('should handle undefined temperature', () => {
        const analysis = service.analyzeTemperature(undefined);
        
        expect(analysis.value).toBe(0);
        expect(analysis.celsius).toBe(-273.15);
        expect(analysis.classification).toBe('ultra-cold');
        expect(analysis.habitabilityScore).toBe(0);
      });

      test('should classify ultra-hot temperatures', () => {
        const sunSurfaceTemp = 5778; // K
        const analysis = service.analyzeTemperature(sunSurfaceTemp);
        
        expect(analysis.classification).toBe('ultra-hot');
        expect(analysis.habitabilityScore).toBe(0);
      });

      test('should calculate optimal habitability score', () => {
        const optimalTemp = 285; // K (12°C)
        const analysis = service.analyzeTemperature(optimalTemp);
        
        expect(analysis.habitabilityScore).toBe(1);
      });
    });

    describe('Luminosity Analysis', () => {
      test('should analyze solar luminosity correctly', () => {
        const solarLuminosity = PHYSICAL_CONSTANTS.SOLAR_LUMINOSITY;
        const analysis = service.analyzeLuminosity(solarLuminosity);
        
        expect(analysis.solarLuminosities).toBeCloseTo(1, 2);
        expect(analysis.magnitude).toBeCloseTo(4.83, 1);
        expect(analysis.classification).toBe('bright'); // Solar luminosity is classified as bright
      });

      test('should handle undefined luminosity', () => {
        const analysis = service.analyzeLuminosity(undefined);
        
        expect(analysis.value).toBe(0);
        expect(analysis.solarLuminosities).toBe(0);
        expect(analysis.magnitude).toBe(Infinity);
        expect(analysis.classification).toBe('dim');
      });

      test('should classify ultra-bright objects', () => {
        const superGiantLuminosity = 50000 * PHYSICAL_CONSTANTS.SOLAR_LUMINOSITY;
        const analysis = service.analyzeLuminosity(superGiantLuminosity);
        
        expect(analysis.classification).toBe('ultra-bright');
        expect(analysis.solarLuminosities).toBeGreaterThan(10000);
      });
    });

    describe('Physical Calculations', () => {
      test('should calculate escape velocity correctly', () => {
        const earthMass = 5.972e24; // kg
        const earthRadius = 6371; // km
        const escapeVelocity = service.calculateEscapeVelocity(earthMass, earthRadius);
        
        // Earth's escape velocity is approximately 11,180 m/s
        expect(escapeVelocity).toBeCloseTo(11180, -2);
      });

      test('should calculate surface area correctly', () => {
        const earthRadius = 6371; // km
        const surfaceArea = service.calculateSurfaceArea(earthRadius);
        
        // Earth's surface area is approximately 5.1e14 m²
        expect(surfaceArea).toBeCloseTo(5.1e14, -13);
      });

      test('should calculate volume correctly', () => {
        const earthRadius = 6371; // km
        const volume = service.calculateVolume(earthRadius);
        
        // Earth's volume is approximately 1.08e21 m³
        expect(volume).toBeCloseTo(1.08e21, -20);
      });

      test('should calculate gravitational force correctly', () => {
        const mass1 = 1000; // kg
        const mass2 = 2000; // kg
        const distance = 10; // m
        const force = service.calculateGravitationalForce(mass1, mass2, distance);
        
        const expectedForce = (PHYSICAL_CONSTANTS.GRAVITATIONAL_CONSTANT * mass1 * mass2) / (distance * distance);
        expect(force).toBeCloseTo(expectedForce, 10);
      });

      test('should calculate tidal force correctly', () => {
        const primaryMass = 5.972e24; // Earth mass
        const secondaryMass = 7.342e22; // Moon mass
        const distance = 384400000; // Earth-Moon distance in meters
        const radius = 1737400; // Moon radius in meters
        
        const tidalForce = service.calculateTidalForce(primaryMass, secondaryMass, distance, radius);
        expect(tidalForce).toBeGreaterThan(0);
      });
    });

    describe('Comprehensive Analysis', () => {
      test('should perform complete physical analysis', () => {
        const mockObject: CelestialObject = {
          id: 'earth',
          name: 'Earth',
          type: 'planet',
          physicalProperties: {
            mass: 5.972e24,
            radius: 6371,
            density: 5514,
            gravity: 9.81,
            temperature: 288,
            luminosity: 0
          }
        } as CelestialObject;

        const analysis = service.analyzePhysicalProperties(mockObject);
        
        expect(analysis.mass.classification).toBe('light');
        expect(analysis.density.classification).toBe('rocky');
        expect(analysis.gravity.classification).toBe('earth-like');
        expect(analysis.temperature.classification).toBe('temperate');
        expect(analysis.luminosity.classification).toBe('dim');
        expect(analysis.escapeVelocity).toBeCloseTo(11180, -2);
      });

      test('should throw error for missing required properties', () => {
        const mockObject = {
          id: 'invalid',
          name: 'Invalid Object',
          type: 'unknown',
          physicalProperties: {
            density: 1000,
            gravity: 1,
            temperature: 200
          }
        } as unknown as CelestialObject;

        expect(() => service.analyzePhysicalProperties(mockObject)).toThrow('Mass and radius are required for physical analysis');
      });
    });
  });

  describe('OrbitalMechanicsService', () => {
    const service = new OrbitalMechanicsService();

    describe('Kepler\'s Laws', () => {
      test('should calculate orbital period using Kepler\'s Third Law', () => {
        const earthSemiMajorAxis = 1.0; // AU
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        const period = service.calculateOrbitalPeriod(earthSemiMajorAxis, solarMass);
        
        // Earth's orbital period is approximately 365.25 days
        expect(period).toBeCloseTo(365.25, 0);
      });

      test('should calculate mean motion correctly', () => {
        const earthSemiMajorAxis = 1.0; // AU
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        const meanMotion = service.calculateMeanMotion(earthSemiMajorAxis, solarMass);
        
        // Earth's mean motion is approximately 0.986 degrees per day
        expect(meanMotion).toBeCloseTo(0.986, 2);
      });

      test('should solve Kepler\'s equation for circular orbit', () => {
        const meanAnomaly = 45; // degrees
        const eccentricity = 0; // circular orbit
        const eccentricAnomaly = service.solveKeplersEquation(meanAnomaly, eccentricity);
        
        // For circular orbit, eccentric anomaly equals mean anomaly
        expect(eccentricAnomaly).toBeCloseTo(meanAnomaly, 5);
      });

      test('should solve Kepler\'s equation for elliptical orbit', () => {
        const meanAnomaly = 45; // degrees
        const eccentricity = 0.1;
        const eccentricAnomaly = service.solveKeplersEquation(meanAnomaly, eccentricity);
        
        expect(eccentricAnomaly).toBeGreaterThan(meanAnomaly);
        expect(eccentricAnomaly).toBeLessThan(90);
      });

      test('should solve Kepler\'s equation for highly eccentric orbit', () => {
        const meanAnomaly = 90; // degrees
        const eccentricity = 0.9; // very elliptical
        const eccentricAnomaly = service.solveKeplersEquation(meanAnomaly, eccentricity);
        
        expect(eccentricAnomaly).toBeGreaterThan(meanAnomaly);
        expect(eccentricAnomaly).toBeLessThan(180);
      });
    });

    describe('Anomaly Calculations', () => {
      test('should calculate true anomaly from eccentric anomaly', () => {
        const eccentricAnomaly = 50; // degrees
        const eccentricity = 0.1;
        const trueAnomaly = service.calculateTrueAnomaly(eccentricAnomaly, eccentricity);
        
        expect(trueAnomaly).toBeGreaterThan(eccentricAnomaly);
        expect(trueAnomaly).toBeLessThan(180);
      });

      test('should calculate orbital radius at periapsis', () => {
        const semiMajorAxis = 1.0; // AU
        const eccentricity = 0.2;
        const trueAnomaly = 0; // at periapsis
        const radius = service.calculateOrbitalRadius(semiMajorAxis, eccentricity, trueAnomaly);
        
        const expectedRadius = semiMajorAxis * (1 - eccentricity);
        expect(radius).toBeCloseTo(expectedRadius, 5);
      });

      test('should calculate orbital radius at apoapsis', () => {
        const semiMajorAxis = 1.0; // AU
        const eccentricity = 0.2;
        const trueAnomaly = 180; // at apoapsis
        const radius = service.calculateOrbitalRadius(semiMajorAxis, eccentricity, trueAnomaly);
        
        const expectedRadius = semiMajorAxis * (1 + eccentricity);
        expect(radius).toBeCloseTo(expectedRadius, 5);
      });
    });

    describe('Orbital Velocity', () => {
      test('should calculate orbital velocity at Earth\'s distance', () => {
        const semiMajorAxis = 1.0; // AU
        const radius = 1.0; // AU
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        const velocity = service.calculateOrbitalVelocity(semiMajorAxis, radius, solarMass);
        
        // Earth's orbital velocity is approximately 29,780 m/s
        expect(velocity).toBeCloseTo(29780, -2);
      });

      test('should calculate velocity at periapsis', () => {
        const semiMajorAxis = 1.0; // AU
        const eccentricity = 0.2;
        const periapsis = semiMajorAxis * (1 - eccentricity);
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        const velocity = service.calculateOrbitalVelocity(semiMajorAxis, periapsis, solarMass);
        
        // Velocity should be higher at periapsis
        const circularVelocity = service.calculateOrbitalVelocity(semiMajorAxis, semiMajorAxis, solarMass);
        expect(velocity).toBeGreaterThan(circularVelocity);
      });
    });

    describe('Coordinate Transformations', () => {
      test('should convert orbital elements to Cartesian coordinates', () => {
        const elements: OrbitalElements = {
          semiMajorAxis: 1.0, // AU
          eccentricity: 0.0167, // Earth's eccentricity
          inclination: 0, // degrees
          longitudeOfAscendingNode: 0, // degrees
          argumentOfPeriapsis: 0, // degrees
          meanAnomalyAtEpoch: 0, // degrees
          epoch: new Date('2000-01-01')
        };
        
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        const timeFromEpoch = 0; // at epoch
        
        const state = service.orbitalElementsToCartesian(elements, solarMass, timeFromEpoch);
        
        expect(state.position.x).toBeCloseTo(1.496e11 * (1 - elements.eccentricity), -8); // periapsis distance
        expect(state.position.y).toBeCloseTo(0, 5);
        expect(state.position.z).toBeCloseTo(0, 5);
        expect(state.velocity.x).toBeCloseTo(0, 2);
        expect(state.velocity.y).toBeGreaterThan(0); // positive y velocity at periapsis
      });

      test('should handle inclined orbit', () => {
        const elements: OrbitalElements = {
          semiMajorAxis: 1.0,
          eccentricity: 0,
          inclination: 90, // 90 degree inclination
          longitudeOfAscendingNode: 0,
          argumentOfPeriapsis: 90, // 90 degree argument of periapsis to get z-component
          meanAnomalyAtEpoch: 0,
          epoch: new Date('2000-01-01')
        };
        
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        const state = service.orbitalElementsToCartesian(elements, solarMass, 0);
        
        // For 90 degree inclination with 90 degree argument of periapsis, should have z-component
        expect(Math.abs(state.position.z)).toBeGreaterThan(1e10); // Should be significant
      });
    });

    describe('Trajectory Prediction', () => {
      test('should predict trajectory over one orbital period', () => {
        const elements: OrbitalElements = {
          semiMajorAxis: 1.0,
          eccentricity: 0.1,
          inclination: 0,
          longitudeOfAscendingNode: 0,
          argumentOfPeriapsis: 0,
          meanAnomalyAtEpoch: 0,
          epoch: new Date('2000-01-01')
        };
        
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        const durationDays = 365.25;
        const timeStepDays = 30;
        
        const prediction = service.predictTrajectory(elements, solarMass, durationDays, timeStepDays);
        
        expect(prediction.period).toBeCloseTo(365.25, 0);
        expect(prediction.apoapsis).toBeCloseTo(1.1, 1);
        expect(prediction.periapsis).toBeCloseTo(0.9, 1);
        expect(prediction.positions.length).toBeGreaterThan(10);
        expect(prediction.eccentricAnomaly.length).toBe(prediction.positions.length);
        expect(prediction.trueAnomaly.length).toBe(prediction.positions.length);
      });
    });

    describe('Gravitational Interactions', () => {
      test('should calculate Hill sphere radius', () => {
        const earthSemiMajorAxis = 1.0; // AU
        const earthMass = PHYSICAL_CONSTANTS.EARTH_MASS;
        const solarMass = PHYSICAL_CONSTANTS.SOLAR_MASS;
        
        const hillSphere = service.calculateHillSphere(earthSemiMajorAxis, earthMass, solarMass);
        
        // Earth's Hill sphere is approximately 1.5 million km
        expect(hillSphere).toBeCloseTo(1.5e9, -8);
      });

      test('should calculate Roche limit', () => {
        const earthRadius = 6371; // km
        const earthMass = PHYSICAL_CONSTANTS.EARTH_MASS;
        const moonMass = 7.342e22; // kg
        
        const rocheLimit = service.calculateRocheLimit(earthRadius, earthMass, moonMass);
        
        // Should be a reasonable distance (less than Moon's actual distance)
        expect(rocheLimit).toBeGreaterThan(0);
        expect(rocheLimit).toBeLessThan(384400000); // Moon's distance
      });
    });

    describe('N-Body Simulation', () => {
      test('should simulate two-body system', () => {
        const bodies = [
          {
            id: 'sun',
            name: 'Sun',
            mass: PHYSICAL_CONSTANTS.SOLAR_MASS,
            position: { x: 0, y: 0, z: 0 },
            velocity: { x: 0, y: 0, z: 0 }
          },
          {
            id: 'earth',
            name: 'Earth',
            mass: PHYSICAL_CONSTANTS.EARTH_MASS,
            position: { x: 1.496e11, y: 0, z: 0 }, // 1 AU
            velocity: { x: 0, y: 29780, z: 0 } // Earth's orbital velocity
          }
        ];
        
        const timeStepSeconds = 86400; // 1 day
        const durationSeconds = 86400 * 30; // 30 days
        
        const simulation = service.simulateNBodySystem(bodies, timeStepSeconds, durationSeconds);
        
        expect(simulation.bodies.length).toBe(2);
        expect(simulation.trajectories.size).toBe(2);
        expect(simulation.energyConservation.length).toBeGreaterThan(1);
        
        // Energy should be approximately conserved (allowing for numerical errors)
        const initialEnergy = simulation.energyConservation[0];
        const finalEnergy = simulation.energyConservation[simulation.energyConservation.length - 1];
        const energyChange = Math.abs((finalEnergy - initialEnergy) / initialEnergy);
        expect(energyChange).toBeLessThan(0.01); // Less than 1% energy change
      });

      test('should handle single body system', () => {
        const bodies = [
          {
            id: 'sun',
            name: 'Sun',
            mass: PHYSICAL_CONSTANTS.SOLAR_MASS,
            position: { x: 0, y: 0, z: 0 },
            velocity: { x: 0, y: 0, z: 0 }
          }
        ];
        
        const simulation = service.simulateNBodySystem(bodies, 86400, 86400 * 7);
        
        expect(simulation.bodies.length).toBe(1);
        expect(simulation.trajectories.get('sun')).toBeDefined();
        
        // Single body should remain stationary
        const trajectory = simulation.trajectories.get('sun')!;
        const initialPos = trajectory[0].position;
        const finalPos = trajectory[trajectory.length - 1].position;
        
        expect(finalPos.x).toBeCloseTo(initialPos.x, 5);
        expect(finalPos.y).toBeCloseTo(initialPos.y, 5);
        expect(finalPos.z).toBeCloseTo(initialPos.z, 5);
      });
    });
  });

  describe('DataOverlayService', () => {
    const service = new DataOverlayService();

    test('should generate radiation belt overlay', () => {
      const params = {
        resolution: 10,
        bounds: {
          min: { x: -10000000, y: -10000000, z: -10000000 },
          max: { x: 10000000, y: 10000000, z: 10000000 }
        }
      };

      const overlay = service.generateRadiationBeltOverlay(
        5.972e24, // Earth mass
        6371,     // Earth radius
        8.0e22,   // Earth magnetic moment
        params
      );

      expect(overlay.type).toBe('radiation_belt');
      expect(overlay.data.length).toBeGreaterThan(0);
      expect(overlay.metadata.units).toBe('particles/cm²/s');
      expect(overlay.additionalData).toHaveProperty('innerBelt');
      expect(overlay.additionalData).toHaveProperty('outerBelt');
    });

    test('should generate magnetic field overlay', () => {
      const params = {
        resolution: 10,
        bounds: {
          min: { x: -10000000, y: -10000000, z: -10000000 },
          max: { x: 10000000, y: 10000000, z: 10000000 }
        }
      };

      const overlay = service.generateMagneticFieldOverlay(
        5.972e24, // Earth mass
        6371,     // Earth radius
        8.0e22,   // Earth magnetic moment
        11.5,     // Earth magnetic tilt
        params
      );

      expect(overlay.type).toBe('magnetic_field');
      expect(overlay.data.length).toBeGreaterThan(0);
      expect(overlay.metadata.units).toBe('Tesla');
      expect(overlay.additionalData).toHaveProperty('fieldLines');
      expect(overlay.additionalData.fieldLines.length).toBeGreaterThan(0);
    });

    test('should generate temperature map overlay', () => {
      const params = {
        resolution: 20,
        bounds: {
          min: { x: -7000000, y: -7000000, z: -7000000 },
          max: { x: 7000000, y: 7000000, z: 7000000 }
        }
      };

      const overlay = service.generateTemperatureMapOverlay(
        6371, // Earth radius
        1.0,  // 1 AU from Sun
        0.31, // Earth albedo
        true, // Has atmosphere
        params
      );

      expect(overlay.type).toBe('temperature_map');
      expect(overlay.data.length).toBeGreaterThan(0);
      expect(overlay.metadata.units).toBe('Kelvin');
      expect(overlay.additionalData).toHaveProperty('baseTemperature');
      expect(overlay.additionalData.baseTemperature).toBeGreaterThan(200);
      expect(overlay.additionalData.baseTemperature).toBeLessThan(300);
    });
  });
});