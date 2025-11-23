import * as fs from 'fs/promises';
import { CelestialObject } from '@cosmic-explorer/types';

export class XmlExporter {
  private fileHandle: fs.FileHandle | null = null;

  async initializeFile(filePath: string): Promise<void> {
    this.fileHandle = await fs.open(filePath, 'w');
    
    // Write XML header and root element
    await this.fileHandle.write('<?xml version="1.0" encoding="UTF-8"?>\n');
    await this.fileHandle.write('<celestialObjects>\n');
  }

  async appendBatch(objects: CelestialObject[]): Promise<void> {
    if (!this.fileHandle) {
      throw new Error('File not initialized');
    }

    if (objects.length === 0) {
      return;
    }

    for (const obj of objects) {
      const xmlString = this.objectToXml(obj);
      await this.fileHandle.write(xmlString);
    }
  }

  async finalizeFile(): Promise<void> {
    if (this.fileHandle) {
      // Close root element
      await this.fileHandle.write('</celestialObjects>\n');
      await this.fileHandle.close();
      this.fileHandle = null;
    }
  }

  private objectToXml(obj: CelestialObject): string {
    const xml = [];
    
    xml.push('  <celestialObject>');
    xml.push(`    <id>${this.escapeXml(obj.id)}</id>`);
    xml.push(`    <name>${this.escapeXml(obj.name)}</name>`);
    
    if (obj.alternativeNames.length > 0) {
      xml.push('    <alternativeNames>');
      obj.alternativeNames.forEach(name => {
        xml.push(`      <name>${this.escapeXml(name)}</name>`);
      });
      xml.push('    </alternativeNames>');
    }
    
    xml.push(`    <type>${this.escapeXml(obj.type)}</type>`);
    
    if (obj.classification) {
      xml.push(`    <classification>${this.escapeXml(obj.classification)}</classification>`);
    }
    
    // Coordinates
    xml.push('    <coordinates>');
    xml.push(`      <rightAscension>${obj.coordinates.rightAscension}</rightAscension>`);
    xml.push(`      <declination>${obj.coordinates.declination}</declination>`);
    xml.push(`      <distance>${obj.coordinates.distance}</distance>`);
    xml.push('    </coordinates>');
    
    // Physical Properties
    xml.push('    <physicalProperties>');
    if (obj.physicalProperties.mass !== undefined) {
      xml.push(`      <mass>${obj.physicalProperties.mass}</mass>`);
    }
    if (obj.physicalProperties.radius !== undefined) {
      xml.push(`      <radius>${obj.physicalProperties.radius}</radius>`);
    }
    if (obj.physicalProperties.density !== undefined) {
      xml.push(`      <density>${obj.physicalProperties.density}</density>`);
    }
    if (obj.physicalProperties.gravity !== undefined) {
      xml.push(`      <gravity>${obj.physicalProperties.gravity}</gravity>`);
    }
    if (obj.physicalProperties.temperature !== undefined) {
      xml.push(`      <temperature>${obj.physicalProperties.temperature}</temperature>`);
    }
    if (obj.physicalProperties.luminosity !== undefined) {
      xml.push(`      <luminosity>${obj.physicalProperties.luminosity}</luminosity>`);
    }
    if (obj.physicalProperties.rotationPeriod !== undefined) {
      xml.push(`      <rotationPeriod>${obj.physicalProperties.rotationPeriod}</rotationPeriod>`);
    }
    xml.push('    </physicalProperties>');
    
    // Chemical Composition
    if (obj.chemicalComposition) {
      xml.push('    <chemicalComposition>');
      if (obj.chemicalComposition.spectralClass) {
        xml.push(`      <spectralClass>${this.escapeXml(obj.chemicalComposition.spectralClass)}</spectralClass>`);
      }
      if (obj.chemicalComposition.elements.length > 0) {
        xml.push('      <elements>');
        obj.chemicalComposition.elements.forEach(element => {
          xml.push(`        <element>`);
          xml.push(`          <name>${this.escapeXml(element.element)}</name>`);
          xml.push(`          <percentage>${element.percentage}</percentage>`);
          xml.push(`        </element>`);
        });
        xml.push('      </elements>');
      }
      xml.push('    </chemicalComposition>');
    }
    
    // Orbital Data
    if (obj.orbitalData) {
      xml.push('    <orbitalData>');
      xml.push(`      <semiMajorAxis>${obj.orbitalData.semiMajorAxis}</semiMajorAxis>`);
      xml.push(`      <eccentricity>${obj.orbitalData.eccentricity}</eccentricity>`);
      xml.push(`      <inclination>${obj.orbitalData.inclination}</inclination>`);
      xml.push(`      <orbitalPeriod>${obj.orbitalData.orbitalPeriod}</orbitalPeriod>`);
      if (obj.orbitalData.periapsis !== undefined) {
        xml.push(`      <periapsis>${obj.orbitalData.periapsis}</periapsis>`);
      }
      if (obj.orbitalData.apoapsis !== undefined) {
        xml.push(`      <apoapsis>${obj.orbitalData.apoapsis}</apoapsis>`);
      }
      xml.push('    </orbitalData>');
    }
    
    // Discovery Info
    xml.push('    <discoveryInfo>');
    if (obj.discoveryInfo.discoveredBy) {
      xml.push(`      <discoveredBy>${this.escapeXml(obj.discoveryInfo.discoveredBy)}</discoveredBy>`);
    }
    if (obj.discoveryInfo.discoveryDate) {
      xml.push(`      <discoveryDate>${obj.discoveryInfo.discoveryDate.toISOString()}</discoveryDate>`);
    }
    if (obj.discoveryInfo.relatedMissions.length > 0) {
      xml.push('      <relatedMissions>');
      obj.discoveryInfo.relatedMissions.forEach(mission => {
        xml.push(`        <mission>${this.escapeXml(mission)}</mission>`);
      });
      xml.push('      </relatedMissions>');
    }
    xml.push('    </discoveryInfo>');
    
    // Visualization Data
    xml.push('    <visualizationData>');
    xml.push(`      <thumbnailUrl>${this.escapeXml(obj.visualizationData.thumbnailUrl)}</thumbnailUrl>`);
    if (obj.visualizationData.modelUrl) {
      xml.push(`      <modelUrl>${this.escapeXml(obj.visualizationData.modelUrl)}</modelUrl>`);
    }
    if (obj.visualizationData.textureUrls.length > 0) {
      xml.push('      <textureUrls>');
      obj.visualizationData.textureUrls.forEach(url => {
        xml.push(`        <url>${this.escapeXml(url)}</url>`);
      });
      xml.push('      </textureUrls>');
    }
    if (obj.visualizationData.color) {
      xml.push(`      <color>${this.escapeXml(obj.visualizationData.color)}</color>`);
    }
    if (obj.visualizationData.brightness !== undefined) {
      xml.push(`      <brightness>${obj.visualizationData.brightness}</brightness>`);
    }
    xml.push('    </visualizationData>');
    
    xml.push(`    <lastUpdated>${obj.lastUpdated.toISOString()}</lastUpdated>`);
    xml.push('  </celestialObject>');
    
    return xml.join('\n') + '\n';
  }

  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}