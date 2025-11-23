import { gql } from 'apollo-server-express';

export const typeDefs = gql`
  scalar Date

  enum ObjectType {
    PLANET
    STAR
    GALAXY
    NEBULA
    COMET
    ASTEROID
    BLACK_HOLE
    QUASAR
    MOON
    DWARF_PLANET
  }

  enum ExportFormat {
    CSV
    JSON
    XML
  }

  enum ExportStatus {
    PENDING
    PROCESSING
    COMPLETED
    FAILED
  }

  type Coordinates {
    rightAscension: Float!
    declination: Float!
    distance: Float!
  }

  type PhysicalProperties {
    mass: Float
    radius: Float
    density: Float
    gravity: Float
    temperature: Float
    luminosity: Float
    rotationPeriod: Float
  }

  type ElementComposition {
    element: String!
    percentage: Float!
  }

  type AtmosphericComposition {
    elements: [ElementComposition!]!
    pressure: Float
    density: Float
  }

  type ChemicalComposition {
    elements: [ElementComposition!]!
    atmosphere: AtmosphericComposition
    spectralClass: String
  }

  type OrbitalData {
    semiMajorAxis: Float!
    eccentricity: Float!
    inclination: Float!
    orbitalPeriod: Float!
    periapsis: Float
    apoapsis: Float
  }

  type DiscoveryInfo {
    discoveredBy: String
    discoveryDate: Date
    relatedMissions: [String!]!
  }

  type VisualizationData {
    thumbnailUrl: String!
    modelUrl: String
    textureUrls: [String!]!
    color: String
    brightness: Float
  }

  type CelestialObject {
    id: ID!
    name: String!
    alternativeNames: [String!]!
    type: ObjectType!
    classification: String
    coordinates: Coordinates!
    physicalProperties: PhysicalProperties!
    chemicalComposition: ChemicalComposition
    orbitalData: OrbitalData
    discoveryInfo: DiscoveryInfo!
    visualizationData: VisualizationData!
    lastUpdated: Date!
  }

  type Position {
    objectId: ID!
    coordinates: Coordinates!
    timestamp: Date!
    velocity: Velocity
  }

  type Velocity {
    x: Float!
    y: Float!
    z: Float!
  }

  input CoordinateFilter {
    minRa: Float
    maxRa: Float
    minDec: Float
    maxDec: Float
  }

  input PropertyFilter {
    minMass: Float
    maxMass: Float
    minRadius: Float
    maxRadius: Float
  }

  input DateRangeFilter {
    start: Date!
    end: Date!
  }

  input CelestialObjectFilter {
    query: String
    types: [ObjectType!]
    coordinates: CoordinateFilter
    properties: PropertyFilter
    discoveryDateRange: DateRangeFilter
  }

  input ExportFilter {
    objectTypes: [String!]
    dateRange: DateRangeFilter
    coordinates: CoordinateFilter
    properties: PropertyFilter
  }

  input ExportRequest {
    format: ExportFormat!
    filter: ExportFilter
    fields: [String!]
    limit: Int
  }

  input Pagination {
    offset: Int = 0
    limit: Int = 50
  }

  type ExportJob {
    id: ID!
    format: ExportFormat!
    status: ExportStatus!
    progress: Int!
    totalRecords: Int
    processedRecords: Int
    filePath: String
    fileSize: Int
    error: String
    createdAt: Date!
    completedAt: Date
    expiresAt: Date!
    downloadUrl: String
  }

  type ExportJobConnection {
    jobs: [ExportJob!]!
    total: Int!
    hasMore: Boolean!
  }

  type CelestialObjectConnection {
    objects: [CelestialObject!]!
    total: Int!
    hasMore: Boolean!
  }

  type Query {
    # Celestial Objects
    celestialObjects(
      filter: CelestialObjectFilter
      pagination: Pagination
    ): CelestialObjectConnection!

    celestialObject(id: ID!): CelestialObject

    # Real-time positions
    realTimePositions(objectIds: [ID!]!): [Position!]!

    # Export Jobs
    exportJob(id: ID!): ExportJob
    
    userExportJobs(
      pagination: Pagination
    ): ExportJobConnection!

    # Search and autocomplete
    searchCelestialObjects(
      query: String!
      limit: Int = 10
    ): [CelestialObject!]!

    # Statistics
    catalogStats: CatalogStats!
  }

  type Mutation {
    # Export operations
    createExport(input: ExportRequest!): ExportJob!
  }

  type Subscription {
    # Real-time position updates
    positionUpdates(objectIds: [ID!]!): Position!
    
    # Export job progress
    exportProgress(jobId: ID!): ExportJob!
  }

  type CatalogStats {
    totalObjects: Int!
    objectsByType: [ObjectTypeCount!]!
    recentlyDiscovered: [CelestialObject!]!
    mostViewed: [CelestialObject!]!
  }

  type ObjectTypeCount {
    type: ObjectType!
    count: Int!
  }
`;