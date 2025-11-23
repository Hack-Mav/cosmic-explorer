import * as fs from 'fs/promises';
import { CelestialObject } from '@cosmic-explorer/types';

export class CsvExporter {
  private fileHandle: fs.FileHandle | null = null;
  private isHeaderWritten = false;

  async initializeFile(filePath: string): Promise<void> {
    this.fileHandle = await fs.open(filePath, 'w');
    this.isHeaderWritten = false;
  }

  async appendBatch(objects: CelestialObject[]): Promise<void> {
    if (!this.fileHandle) {
      throw new Error('File not initialized');
    }

    if (objects.length === 0) {
      return;
    }

    // Write header if this is the first batch
    if (!this.isHeaderWritten) {
      const header = this.generateCsvHeader();
      await this.fileHandle.write(header + '\n');
      this.isHeaderWritten = true;
    }

    // Write data rows
    for (const obj of objects) {
      const row = this.objectToCsvRow(obj);
      await this.fileHandle.write(row + '\n');
    }
  }

  async finalizeFile(): Promise<void> {
    if (this.fileHandle) {
      await this.fileHandle.close();
      this.fileHandle = null;
    }
  }

  private generateCsvHeader(): string {
    const headers = [
      'id',
      'name',
      'alternativeNames',
      'type',
      'classification',
      'rightAscension',
      'declination',
      'distance',
      'mass',
      'radius',
      'density',
      'gravity',
      'temperature',
      'luminosity',
      'rotationPeriod',
      'spectralClass',
      'discoveredBy',
      'discoveryDate',
      'relatedMissions',
      'thumbnailUrl',
      'lastUpdated'
    ];

    return headers.map(h => this.escapeCsvField(h)).join(',');
  }

  private objectToCsvRow(obj: CelestialObject): string {
    const fields = [
      obj.id,
      obj.name,
      obj.alternativeNames.join(';'),
      obj.type,
      obj.classification || '',
      obj.coordinates.rightAscension?.toString() || '',
      obj.coordinates.declination?.toString() || '',
      obj.coordinates.distance?.toString() || '',
      obj.physicalProperties.mass?.toString() || '',
      obj.physicalProperties.radius?.toString() || '',
      obj.physicalProperties.density?.toString() || '',
      obj.physicalProperties.gravity?.toString() || '',
      obj.physicalProperties.temperature?.toString() || '',
      obj.physicalProperties.luminosity?.toString() || '',
      obj.physicalProperties.rotationPeriod?.toString() || '',
      obj.chemicalComposition?.spectralClass || '',
      obj.discoveryInfo.discoveredBy || '',
      obj.discoveryInfo.discoveryDate?.toISOString() || '',
      obj.discoveryInfo.relatedMissions.join(';'),
      obj.visualizationData.thumbnailUrl,
      obj.lastUpdated.toISOString()
    ];

    return fields.map(f => this.escapeCsvField(f)).join(',');
  }

  private escapeCsvField(field: string): string {
    if (field.includes(',') || field.includes('"') || field.includes('\n')) {
      return `"${field.replace(/"/g, '""')}"`;
    }
    return field;
  }
}