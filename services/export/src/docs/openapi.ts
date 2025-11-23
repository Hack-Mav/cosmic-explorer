import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Cosmic Explorer Export API',
      version: '1.0.0',
      description: 'Data export and API service for celestial object data',
      contact: {
        name: 'Cosmic Explorer Team',
        email: 'api@cosmic-explorer.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3005/api/v1',
        description: 'Development server'
      },
      {
        url: 'https://api.cosmic-explorer.com/v1',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        CelestialObject: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Unique identifier for the celestial object'
            },
            name: {
              type: 'string',
              description: 'Primary name of the celestial object'
            },
            alternativeNames: {
              type: 'array',
              items: { type: 'string' },
              description: 'Alternative names for the object'
            },
            type: {
              type: 'string',
              enum: ['PLANET', 'STAR', 'GALAXY', 'NEBULA', 'COMET', 'ASTEROID', 'BLACK_HOLE', 'QUASAR', 'MOON', 'DWARF_PLANET'],
              description: 'Type of celestial object'
            },
            classification: {
              type: 'string',
              description: 'Scientific classification'
            },
            coordinates: {
              $ref: '#/components/schemas/Coordinates'
            },
            physicalProperties: {
              $ref: '#/components/schemas/PhysicalProperties'
            },
            chemicalComposition: {
              $ref: '#/components/schemas/ChemicalComposition'
            },
            orbitalData: {
              $ref: '#/components/schemas/OrbitalData'
            },
            discoveryInfo: {
              $ref: '#/components/schemas/DiscoveryInfo'
            },
            visualizationData: {
              $ref: '#/components/schemas/VisualizationData'
            },
            lastUpdated: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp'
            }
          },
          required: ['id', 'name', 'type', 'coordinates', 'physicalProperties', 'discoveryInfo', 'visualizationData', 'lastUpdated']
        },
        Coordinates: {
          type: 'object',
          properties: {
            rightAscension: {
              type: 'number',
              description: 'Right ascension in degrees'
            },
            declination: {
              type: 'number',
              description: 'Declination in degrees'
            },
            distance: {
              type: 'number',
              description: 'Distance in light years'
            }
          },
          required: ['rightAscension', 'declination', 'distance']
        },
        PhysicalProperties: {
          type: 'object',
          properties: {
            mass: {
              type: 'number',
              description: 'Mass in kilograms'
            },
            radius: {
              type: 'number',
              description: 'Radius in kilometers'
            },
            density: {
              type: 'number',
              description: 'Density in kg/m³'
            },
            gravity: {
              type: 'number',
              description: 'Surface gravity in m/s²'
            },
            temperature: {
              type: 'number',
              description: 'Temperature in Kelvin'
            },
            luminosity: {
              type: 'number',
              description: 'Luminosity in watts'
            },
            rotationPeriod: {
              type: 'number',
              description: 'Rotation period in hours'
            }
          }
        },
        ChemicalComposition: {
          type: 'object',
          properties: {
            elements: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/ElementComposition'
              }
            },
            atmosphere: {
              $ref: '#/components/schemas/AtmosphericComposition'
            },
            spectralClass: {
              type: 'string',
              description: 'Spectral classification'
            }
          }
        },
        ElementComposition: {
          type: 'object',
          properties: {
            element: {
              type: 'string',
              description: 'Chemical element symbol'
            },
            percentage: {
              type: 'number',
              description: 'Percentage composition'
            }
          },
          required: ['element', 'percentage']
        },
        AtmosphericComposition: {
          type: 'object',
          properties: {
            elements: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/ElementComposition'
              }
            },
            pressure: {
              type: 'number',
              description: 'Atmospheric pressure in Pascals'
            },
            density: {
              type: 'number',
              description: 'Atmospheric density in kg/m³'
            }
          }
        },
        OrbitalData: {
          type: 'object',
          properties: {
            semiMajorAxis: {
              type: 'number',
              description: 'Semi-major axis in AU'
            },
            eccentricity: {
              type: 'number',
              description: 'Orbital eccentricity'
            },
            inclination: {
              type: 'number',
              description: 'Orbital inclination in degrees'
            },
            orbitalPeriod: {
              type: 'number',
              description: 'Orbital period in days'
            },
            periapsis: {
              type: 'number',
              description: 'Periapsis distance in AU'
            },
            apoapsis: {
              type: 'number',
              description: 'Apoapsis distance in AU'
            }
          },
          required: ['semiMajorAxis', 'eccentricity', 'inclination', 'orbitalPeriod']
        },
        DiscoveryInfo: {
          type: 'object',
          properties: {
            discoveredBy: {
              type: 'string',
              description: 'Name of discoverer'
            },
            discoveryDate: {
              type: 'string',
              format: 'date-time',
              description: 'Discovery date'
            },
            relatedMissions: {
              type: 'array',
              items: { type: 'string' },
              description: 'Related space missions'
            }
          },
          required: ['relatedMissions']
        },
        VisualizationData: {
          type: 'object',
          properties: {
            thumbnailUrl: {
              type: 'string',
              description: 'URL to thumbnail image'
            },
            modelUrl: {
              type: 'string',
              description: 'URL to 3D model'
            },
            textureUrls: {
              type: 'array',
              items: { type: 'string' },
              description: 'URLs to texture images'
            },
            color: {
              type: 'string',
              description: 'Primary color (hex code)'
            },
            brightness: {
              type: 'number',
              description: 'Brightness value'
            }
          },
          required: ['thumbnailUrl', 'textureUrls']
        },
        ExportRequest: {
          type: 'object',
          properties: {
            format: {
              type: 'string',
              enum: ['csv', 'json', 'xml'],
              description: 'Export format'
            },
            filter: {
              $ref: '#/components/schemas/ExportFilter'
            },
            fields: {
              type: 'array',
              items: { type: 'string' },
              description: 'Specific fields to export'
            },
            limit: {
              type: 'integer',
              maximum: 100000,
              description: 'Maximum number of records to export'
            }
          },
          required: ['format']
        },
        ExportFilter: {
          type: 'object',
          properties: {
            objectTypes: {
              type: 'array',
              items: { type: 'string' },
              description: 'Filter by object types'
            },
            dateRange: {
              type: 'object',
              properties: {
                start: {
                  type: 'string',
                  format: 'date-time'
                },
                end: {
                  type: 'string',
                  format: 'date-time'
                }
              }
            },
            coordinates: {
              type: 'object',
              properties: {
                minRa: { type: 'number' },
                maxRa: { type: 'number' },
                minDec: { type: 'number' },
                maxDec: { type: 'number' }
              }
            },
            properties: {
              type: 'object',
              properties: {
                minMass: { type: 'number' },
                maxMass: { type: 'number' },
                minRadius: { type: 'number' },
                maxRadius: { type: 'number' }
              }
            }
          }
        },
        ExportJob: {
          type: 'object',
          properties: {
            jobId: {
              type: 'string',
              description: 'Unique job identifier'
            },
            format: {
              type: 'string',
              enum: ['csv', 'json', 'xml']
            },
            status: {
              type: 'string',
              enum: ['pending', 'processing', 'completed', 'failed']
            },
            progress: {
              type: 'integer',
              minimum: 0,
              maximum: 100,
              description: 'Progress percentage'
            },
            totalRecords: {
              type: 'integer',
              description: 'Total number of records to export'
            },
            processedRecords: {
              type: 'integer',
              description: 'Number of records processed'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            completedAt: {
              type: 'string',
              format: 'date-time'
            },
            expiresAt: {
              type: 'string',
              format: 'date-time'
            },
            error: {
              type: 'string',
              description: 'Error message if job failed'
            },
            downloadUrl: {
              type: 'string',
              description: 'URL to download completed export'
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            },
            details: {
              type: 'object',
              description: 'Additional error details'
            }
          },
          required: ['error']
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts']
};

export const specs = swaggerJsdoc(options);