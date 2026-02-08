export type AgeGroup = 'children' | 'teens' | 'adults' | 'all';

export interface ContentComplexity {
  readingLevel: number; // 1-10 scale
  vocabularyComplexity: number; // 1-10 scale
  conceptDifficulty: number; // 1-10 scale
}

/**
 * Determines if content is appropriate for a given age group
 */
export function isContentAppropriate(
  complexity: ContentComplexity,
  ageGroup: AgeGroup
): boolean {
  if (ageGroup === 'all') return true;

  const thresholds = {
    children: { reading: 4, vocabulary: 4, concept: 4 },
    teens: { reading: 7, vocabulary: 7, concept: 7 },
    adults: { reading: 10, vocabulary: 10, concept: 10 },
  };

  const threshold = thresholds[ageGroup];

  return (
    complexity.readingLevel <= threshold.reading &&
    complexity.vocabularyComplexity <= threshold.vocabulary &&
    complexity.conceptDifficulty <= threshold.concept
  );
}

/**
 * Simplifies text for younger audiences
 */
export function simplifyText(text: string, ageGroup: AgeGroup): string {
  if (ageGroup === 'adults' || ageGroup === 'all') return text;

  let simplified = text;

  if (ageGroup === 'children') {
    // Replace complex words with simpler alternatives
    const replacements: Record<string, string> = {
      'approximately': 'about',
      'approximate': 'about',
      'celestial': 'space',
      'terrestrial': 'rocky',
      'astronomical': 'space',
      'phenomenon': 'event',
      'magnitude': 'size',
      'velocity': 'speed',
      'orbit': 'circle around',
      'atmosphere': 'air',
      'composition': 'what it\'s made of',
      'diameter': 'width',
      'radius': 'distance from center',
      'gravitational': 'gravity',
      'luminosity': 'brightness',
      'spectral': 'light',
      'electromagnetic': 'light and energy',
    };

    Object.entries(replacements).forEach(([complex, simple]) => {
      const regex = new RegExp(`\\b${complex}\\b`, 'gi');
      simplified = simplified.replace(regex, simple);
    });

    // Shorten long sentences
    simplified = simplified
      .split('. ')
      .map(sentence => {
        if (sentence.split(' ').length > 15) {
          // Try to split at conjunctions
          return sentence.replace(/, and /g, '. And ').replace(/, but /g, '. But ');
        }
        return sentence;
      })
      .join('. ');
  }

  if (ageGroup === 'teens') {
    // Moderate simplification for teens
    const replacements: Record<string, string> = {
      'approximately': 'about',
      'approximate': 'about',
      'phenomenon': 'event',
      'magnitude': 'size',
    };

    Object.entries(replacements).forEach(([complex, simple]) => {
      const regex = new RegExp(`\\b${complex}\\b`, 'gi');
      simplified = simplified.replace(regex, simple);
    });
  }

  return simplified;
}

/**
 * Filters vocabulary terms based on age appropriateness
 */
export function filterVocabulary(
  vocabulary: { term: string; definition: string }[],
  ageGroup: AgeGroup
): { term: string; definition: string }[] {
  if (ageGroup === 'adults' || ageGroup === 'all') return vocabulary;

  return vocabulary.filter(item => {
    const termLength = item.term.length;
    const definitionWords = item.definition.split(' ').length;

    if (ageGroup === 'children') {
      // Keep only simple terms for children
      return termLength < 15 && definitionWords < 20;
    }

    if (ageGroup === 'teens') {
      // More lenient for teens
      return termLength < 25 && definitionWords < 40;
    }

    return true;
  });
}

/**
 * Calculates content complexity score
 */
export function calculateComplexity(text: string): ContentComplexity {
  const words = text.split(/\s+/);
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  // Average word length
  const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / words.length;
  
  // Average sentence length
  const avgSentenceLength = words.length / sentences.length;
  
  // Complex word count (words with 3+ syllables)
  const complexWords = words.filter(word => estimateSyllables(word) >= 3).length;
  const complexWordRatio = complexWords / words.length;

  // Calculate scores (1-10 scale)
  const readingLevel = Math.min(10, Math.round(
    (avgSentenceLength / 20) * 5 + (avgWordLength / 10) * 5
  ));

  const vocabularyComplexity = Math.min(10, Math.round(
    (avgWordLength / 8) * 5 + (complexWordRatio * 10) * 5
  ));

  const conceptDifficulty = Math.min(10, Math.round(
    (readingLevel + vocabularyComplexity) / 2
  ));

  return {
    readingLevel,
    vocabularyComplexity,
    conceptDifficulty,
  };
}

/**
 * Estimates syllable count in a word
 */
function estimateSyllables(word: string): number {
  word = word.toLowerCase();
  if (word.length <= 3) return 1;
  
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  
  const syllables = word.match(/[aeiouy]{1,2}/g);
  return syllables ? syllables.length : 1;
}

/**
 * Gets age-appropriate content recommendations
 */
export function getAgeGroupRecommendation(complexity: ContentComplexity): AgeGroup {
  const avgComplexity = (
    complexity.readingLevel +
    complexity.vocabularyComplexity +
    complexity.conceptDifficulty
  ) / 3;

  if (avgComplexity <= 4) return 'children';
  if (avgComplexity <= 7) return 'teens';
  return 'adults';
}

/**
 * Formats content for specific age group
 */
export function formatContentForAge(
  content: {
    title: string;
    facts: string[];
    didYouKnow?: string;
    vocabulary?: { term: string; definition: string }[];
  },
  ageGroup: AgeGroup
) {
  return {
    title: content.title,
    facts: content.facts.map(fact => simplifyText(fact, ageGroup)),
    didYouKnow: content.didYouKnow ? simplifyText(content.didYouKnow, ageGroup) : undefined,
    vocabulary: content.vocabulary ? filterVocabulary(content.vocabulary, ageGroup) : undefined,
  };
}
