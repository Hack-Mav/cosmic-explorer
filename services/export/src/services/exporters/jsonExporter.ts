import * as fs from 'fs/promises';
import { CelestialObject } from '@cosmic-explorer/types';

export class JsonExporter {
  private fileHandle: fs.FileHandle | null = null;
  private isFirstBatch = true;

  async initializeFile(filePath: string): Promise<void> {
    this.fileHandle = await fs.open(filePath, 'w');
    this.isFirstBatch = true;
    
    // Start JSON array
    await this.fileHandle.write('[\n');
  }

  async appendBatch(objects: CelestialObject[]): Promise<void> {
    if (!this.fileHandle) {
      throw new Error('File not initialized');
    }

    if (objects.length === 0) {
      return;
    }

    for (let i = 0; i < objects.length; i++) {
      const obj = objects[i];
      
      // Add comma separator if not the first object
      if (!this.isFirstBatch || i > 0) {
        await this.fileHandle.write(',\n');
      }
      
      // Write the object as formatted JSON
      const jsonString = JSON.stringify(this.sanitizeObject(obj), null, 2);
      
      // Indent the JSON object
      const indentedJson = jsonString
        .split('\n')
        .map(line => '  ' + line)
        .join('\n');
      
      await this.fileHandle.write(indentedJson);
      
      if (this.isFirstBatch && i === 0) {
        this.isFirstBatch = false;
      }
    }
  }

  async finalizeFile(): Promise<void> {
    if (this.fileHandle) {
      // Close JSON array
      await this.fileHandle.write('\n]');
      await this.fileHandle.close();
      this.fileHandle = null;
    }
  }

  private sanitizeObject(obj: CelestialObject): any {
    // Convert dates to ISO strings and handle undefined values
    return {
      id: obj.id,
      name: obj.name,
      alternativeNames: obj.alternativeNames,
      type: obj.type,
      classification: obj.classification || null,
      coordinates: {
        rightAscension: obj.coordinates.rightAscension,
        declination: obj.coordinates.declination,
        distance: obj.coordinates.distance
      },
      physicalProperties: {
        mass: obj.physicalProperties.mass || null,
        radius: obj.physicalProperties.radius || null,
        density: obj.physicalProperties.density || null,
        gravity: obj.physicalProperties.gravity || null,
        temperature: obj.physicalProperties.temperature || null,
        luminosity: obj.physicalProperties.luminosity || null,
        rotationPeriod: obj.physicalProperties.rotationPeriod || null
      },
      chemicalComposition: obj.chemicalComposition || null,
      orbitalData: obj.orbitalData || null,
      discoveryInfo: {
        discoveredBy: obj.discoveryInfo.discoveredBy || null,
        discoveryDate: obj.discoveryInfo.discoveryDate?.toISOString() || null,
        relatedMissions: obj.discoveryInfo.relatedMissions
      },
      visualizationData: {
        thumbnailUrl: obj.visualizationData.thumbnailUrl,
        modelUrl: obj.visualizationData.modelUrl || null,
        textureUrls: obj.visualizationData.textureUrls,
        color: obj.visualizationData.color || null,
        brightness: obj.visualizationData.brightness || null
      },
      lastUpdated: obj.lastUpdated.toISOString()
    };
  }
}