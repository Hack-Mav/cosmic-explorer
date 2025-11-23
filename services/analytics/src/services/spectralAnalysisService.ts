import { ChemicalComposition, ElementComposition } from '@cosmic-explorer/types';

/**
 * Spectral line data for element identification
 */
export interface SpectralLine {
  wavelength: number; // in nanometers
  element: string;
  intensity: number; // relative intensity 0-1
  type: 'emission' | 'absorption';
}

/**
 * Spectral analysis result
 */
export interface SpectralAnalysisResult {
  dominantElements: ElementComposition[];
  spectralClass: string;
  temperature: number; // estimated temperature in K
  metallicity: number; // [Fe/H] ratio
  redshift?: number; // cosmological redshift
  spectralLines: SpectralLine[];
  visualizationData: SpectralVisualizationData;
}

/**
 * Data structure for spectral visualization
 */
export interface SpectralVisualizationData {
  wavelengths: number[]; // wavelength array in nm
  intensities: number[]; // normalized intensity array
  continuum: number[]; // continuum level
  peaks: SpectralPeak[];
  colorMapping: ColorMapping[];
}

export interface SpectralPeak {
  wavelength: number;
  intensity: number;
  element: string;
  confidence: number; // 0-1
}

export interface ColorMapping {
  wavelength: number;
  rgb: [number, number, number];
}

/**
 * Spectral class definitions based on temperature
 */
export const SPECTRAL_CLASSES = {
  O: { tempRange: [30000, 60000], color: 'blue', description: 'Very hot blue stars' },
  B: { tempRange: [10000, 30000], color: 'blue-white', description: 'Hot blue-white stars' },
  A: { tempRange: [7500, 10000], color: 'white', description: 'White stars' },
  F: { tempRange: [6000, 7500], color: 'yellow-white', description: 'Yellow-white stars' },
  G: { tempRange: [5200, 6000], color: 'yellow', description: 'Yellow stars like the Sun' },
  K: { tempRange: [3700, 5200], color: 'orange', description: 'Orange stars' },
  M: { tempRange: [2400, 3700], color: 'red', description: 'Red dwarf stars' },
  L: { tempRange: [1300, 2400], color: 'brown', description: 'Brown dwarfs' },
  T: { tempRange: [500, 1300], color: 'brown', description: 'Cool brown dwarfs' },
  Y: { tempRange: [250, 500], color: 'brown', description: 'Ultra-cool brown dwarfs' }
} as const;

/**
 * Common spectral lines for element identification
 */
export const SPECTRAL_LINE_DATABASE: SpectralLine[] = [
  // Hydrogen Balmer series
  { wavelength: 656.3, element: 'H', intensity: 1.0, type: 'emission' }, // H-alpha
  { wavelength: 486.1, element: 'H', intensity: 0.8, type: 'emission' }, // H-beta
  { wavelength: 434.0, element: 'H', intensity: 0.6, type: 'emission' }, // H-gamma
  { wavelength: 410.2, element: 'H', intensity: 0.4, type: 'emission' }, // H-delta
  
  // Helium lines
  { wavelength: 587.6, element: 'He', intensity: 0.7, type: 'emission' }, // He I
  { wavelength: 501.6, element: 'He', intensity: 0.5, type: 'emission' }, // He I
  { wavelength: 468.6, element: 'He', intensity: 0.6, type: 'emission' }, // He II
  
  // Oxygen lines
  { wavelength: 630.0, element: 'O', intensity: 0.8, type: 'emission' }, // [O I]
  { wavelength: 636.4, element: 'O', intensity: 0.6, type: 'emission' }, // [O I]
  { wavelength: 500.7, element: 'O', intensity: 0.9, type: 'emission' }, // [O III]
  
  // Sodium D lines
  { wavelength: 589.0, element: 'Na', intensity: 0.9, type: 'absorption' }, // Na D1
  { wavelength: 589.6, element: 'Na', intensity: 0.9, type: 'absorption' }, // Na D2
  
  // Iron lines
  { wavelength: 526.9, element: 'Fe', intensity: 0.7, type: 'absorption' },
  { wavelength: 438.4, element: 'Fe', intensity: 0.6, type: 'absorption' },
  
  // Calcium H and K lines
  { wavelength: 393.4, element: 'Ca', intensity: 0.8, type: 'absorption' }, // Ca K
  { wavelength: 396.8, element: 'Ca', intensity: 0.8, type: 'absorption' }, // Ca H
  
  // Magnesium
  { wavelength: 518.4, element: 'Mg', intensity: 0.7, type: 'absorption' },
  
  // Carbon
  { wavelength: 658.8, element: 'C', intensity: 0.6, type: 'emission' },
];

/**
 * Service for analyzing spectral data and chemical composition
 */
export class SpectralAnalysisService {
  /**
   * Analyze spectral data to determine chemical composition and properties
   */
  public analyzeSpectrum(
    wavelengths: number[],
    intensities: number[],
    knownComposition?: ChemicalComposition
  ): SpectralAnalysisResult {
    if (wavelengths.length !== intensities.length) {
      throw new Error('Wavelength and intensity arrays must have the same length');
    }

    const spectralLines = this.identifySpectralLines(wavelengths, intensities);
    const dominantElements = this.extractElementComposition(spectralLines);
    const temperature = this.estimateTemperature(spectralLines, intensities);
    const spectralClass = this.classifySpectrum(temperature, dominantElements);
    const metallicity = this.calculateMetallicity(dominantElements);
    const visualizationData = this.generateVisualizationData(wavelengths, intensities, spectralLines);

    return {
      dominantElements,
      spectralClass,
      temperature,
      metallicity,
      spectralLines,
      visualizationData
    };
  }

  /**
   * Identify spectral lines in the data
   */
  public identifySpectralLines(wavelengths: number[], intensities: number[]): SpectralLine[] {
    const identifiedLines: SpectralLine[] = [];
    const peaks = this.findPeaks(wavelengths, intensities);
    
    for (const peak of peaks) {
      // Find matching lines in database within tolerance
      const tolerance = 2.0; // nm
      const matchingLines = SPECTRAL_LINE_DATABASE.filter(line => 
        Math.abs(line.wavelength - peak.wavelength) < tolerance
      );

      if (matchingLines.length > 0) {
        // Use the closest match
        const closestMatch = matchingLines.reduce((closest, current) => 
          Math.abs(current.wavelength - peak.wavelength) < Math.abs(closest.wavelength - peak.wavelength)
            ? current : closest
        );

        identifiedLines.push({
          wavelength: peak.wavelength,
          element: closestMatch.element,
          intensity: peak.intensity,
          type: closestMatch.type
        });
      }
    }

    return identifiedLines;
  }

  /**
   * Find peaks in spectral data
   */
  private findPeaks(wavelengths: number[], intensities: number[]): SpectralPeak[] {
    const peaks: SpectralPeak[] = [];
    const threshold = 0.1; // minimum relative intensity
    
    for (let i = 1; i < intensities.length - 1; i++) {
      const current = intensities[i];
      const prev = intensities[i - 1];
      const next = intensities[i + 1];
      
      // Check if this is a local maximum above threshold
      if (current > prev && current > next && current > threshold) {
        peaks.push({
          wavelength: wavelengths[i],
          intensity: current,
          element: 'unknown',
          confidence: Math.min(current, 1.0)
        });
      }
    }
    
    return peaks.sort((a, b) => b.intensity - a.intensity); // Sort by intensity descending
  }

  /**
   * Extract element composition from spectral lines
   */
  public extractElementComposition(spectralLines: SpectralLine[]): ElementComposition[] {
    const elementIntensities = new Map<string, number>();
    
    // Sum intensities for each element
    for (const line of spectralLines) {
      const current = elementIntensities.get(line.element) || 0;
      elementIntensities.set(line.element, current + line.intensity);
    }
    
    // Calculate total intensity
    const totalIntensity = Array.from(elementIntensities.values()).reduce((sum, intensity) => sum + intensity, 0);
    
    // Convert to percentages
    const composition: ElementComposition[] = [];
    for (const [element, intensity] of elementIntensities) {
      composition.push({
        element,
        percentage: (intensity / totalIntensity) * 100
      });
    }
    
    return composition.sort((a, b) => b.percentage - a.percentage);
  }

  /**
   * Estimate temperature from spectral characteristics
   */
  public estimateTemperature(spectralLines: SpectralLine[], intensities: number[]): number {
    // Look for temperature-sensitive line ratios
    const hydrogenLines = spectralLines.filter(line => line.element === 'H');
    const heliumLines = spectralLines.filter(line => line.element === 'He');
    const metalLines = spectralLines.filter(line => !['H', 'He'].includes(line.element));
    
    // Use Wien's displacement law approximation based on peak wavelength
    const maxIntensityIndex = intensities.indexOf(Math.max(...intensities));
    const peakWavelength = maxIntensityIndex < intensities.length ? 
      400 + (maxIntensityIndex / intensities.length) * 300 : 550; // Default to 550nm if not found
    
    // Wien's displacement: λ_max * T = 2.898 × 10^-3 m⋅K
    const temperature = 2.898e-3 / (peakWavelength * 1e-9);
    
    // Adjust based on line ratios
    let adjustedTemp = temperature;
    
    if (heliumLines.length > hydrogenLines.length) {
      adjustedTemp *= 1.5; // Hotter stars show more helium
    }
    
    if (metalLines.length > hydrogenLines.length) {
      adjustedTemp *= 0.8; // Cooler stars show more metal lines
    }
    
    return Math.max(1000, Math.min(50000, adjustedTemp)); // Clamp to reasonable range
  }

  /**
   * Classify spectrum based on temperature and composition
   */
  public classifySpectrum(temperature: number, composition: ElementComposition[]): string {
    // Find the appropriate spectral class
    for (const [className, classData] of Object.entries(SPECTRAL_CLASSES)) {
      if (temperature >= classData.tempRange[0] && temperature <= classData.tempRange[1]) {
        // Add subclass based on temperature within range
        const tempFraction = (temperature - classData.tempRange[0]) / 
          (classData.tempRange[1] - classData.tempRange[0]);
        const subclass = Math.floor((1 - tempFraction) * 10); // 0-9 subclass
        return `${className}${subclass}`;
      }
    }
    
    // Default classification for extreme temperatures
    if (temperature > 60000) return 'O0';
    if (temperature < 250) return 'Y9';
    
    return 'Unknown';
  }

  /**
   * Calculate metallicity [Fe/H] ratio
   */
  public calculateMetallicity(composition: ElementComposition[]): number {
    const iron = composition.find(el => el.element === 'Fe');
    const hydrogen = composition.find(el => el.element === 'H');
    
    if (!iron || !hydrogen) {
      return 0; // Solar metallicity as default
    }
    
    // Simplified metallicity calculation
    // [Fe/H] = log10(N_Fe/N_H) - log10(N_Fe/N_H)_sun
    const feHRatio = iron.percentage / hydrogen.percentage;
    const solarFeHRatio = 0.00007; // Approximate solar Fe/H ratio
    
    return Math.log10(feHRatio / solarFeHRatio);
  }

  /**
   * Generate visualization data for spectral display
   */
  public generateVisualizationData(
    wavelengths: number[],
    intensities: number[],
    spectralLines: SpectralLine[]
  ): SpectralVisualizationData {
    const peaks = spectralLines.map(line => ({
      wavelength: line.wavelength,
      intensity: line.intensity,
      element: line.element,
      confidence: line.intensity
    }));

    const colorMapping = this.generateColorMapping(wavelengths);
    const continuum = this.calculateContinuum(intensities);

    return {
      wavelengths: [...wavelengths],
      intensities: [...intensities],
      continuum,
      peaks,
      colorMapping
    };
  }

  /**
   * Generate color mapping for wavelengths (visible spectrum)
   */
  private generateColorMapping(wavelengths: number[]): ColorMapping[] {
    return wavelengths.map(wavelength => ({
      wavelength,
      rgb: this.wavelengthToRGB(wavelength)
    }));
  }

  /**
   * Convert wavelength to RGB color
   */
  private wavelengthToRGB(wavelength: number): [number, number, number] {
    let r = 0, g = 0, b = 0;
    
    if (wavelength >= 380 && wavelength < 440) {
      r = -(wavelength - 440) / (440 - 380);
      g = 0;
      b = 1;
    } else if (wavelength >= 440 && wavelength < 490) {
      r = 0;
      g = (wavelength - 440) / (490 - 440);
      b = 1;
    } else if (wavelength >= 490 && wavelength < 510) {
      r = 0;
      g = 1;
      b = -(wavelength - 510) / (510 - 490);
    } else if (wavelength >= 510 && wavelength < 580) {
      r = (wavelength - 510) / (580 - 510);
      g = 1;
      b = 0;
    } else if (wavelength >= 580 && wavelength < 645) {
      r = 1;
      g = -(wavelength - 645) / (645 - 580);
      b = 0;
    } else if (wavelength >= 645 && wavelength <= 750) {
      r = 1;
      g = 0;
      b = 0;
    }
    
    // Intensity factor for wavelengths near the edges
    let factor = 1;
    if (wavelength >= 380 && wavelength < 420) {
      factor = 0.3 + 0.7 * (wavelength - 380) / (420 - 380);
    } else if (wavelength >= 700 && wavelength <= 750) {
      factor = 0.3 + 0.7 * (750 - wavelength) / (750 - 700);
    }
    
    return [
      Math.round(255 * r * factor),
      Math.round(255 * g * factor),
      Math.round(255 * b * factor)
    ];
  }

  /**
   * Calculate continuum level for spectral data
   */
  private calculateContinuum(intensities: number[]): number[] {
    // Simple moving average for continuum estimation
    const windowSize = Math.max(5, Math.floor(intensities.length / 20));
    const continuum: number[] = [];
    
    for (let i = 0; i < intensities.length; i++) {
      const start = Math.max(0, i - Math.floor(windowSize / 2));
      const end = Math.min(intensities.length, i + Math.floor(windowSize / 2));
      
      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += intensities[j];
      }
      
      continuum.push(sum / (end - start));
    }
    
    return continuum;
  }
}