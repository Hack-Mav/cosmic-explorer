import { describe, it, expect } from 'vitest';
import {
  isContentAppropriate,
  simplifyText,
  filterVocabulary,
  calculateComplexity,
  getAgeGroupRecommendation,
  formatContentForAge,
} from '../contentFilter';

describe('contentFilter', () => {
  describe('isContentAppropriate', () => {
    it('returns true for all age group', () => {
      const complexity = { readingLevel: 10, vocabularyComplexity: 10, conceptDifficulty: 10 };
      expect(isContentAppropriate(complexity, 'all')).toBe(true);
    });

    it('filters content for children', () => {
      const simpleContent = { readingLevel: 3, vocabularyComplexity: 3, conceptDifficulty: 3 };
      const complexContent = { readingLevel: 8, vocabularyComplexity: 8, conceptDifficulty: 8 };

      expect(isContentAppropriate(simpleContent, 'children')).toBe(true);
      expect(isContentAppropriate(complexContent, 'children')).toBe(false);
    });

    it('filters content for teens', () => {
      const moderateContent = { readingLevel: 6, vocabularyComplexity: 6, conceptDifficulty: 6 };
      const complexContent = { readingLevel: 9, vocabularyComplexity: 9, conceptDifficulty: 9 };

      expect(isContentAppropriate(moderateContent, 'teens')).toBe(true);
      expect(isContentAppropriate(complexContent, 'teens')).toBe(false);
    });

    it('allows all content for adults', () => {
      const complexity = { readingLevel: 10, vocabularyComplexity: 10, conceptDifficulty: 10 };
      expect(isContentAppropriate(complexity, 'adults')).toBe(true);
    });
  });

  describe('simplifyText', () => {
    it('does not modify text for adults', () => {
      const text = 'The celestial phenomenon demonstrates astronomical magnitude.';
      expect(simplifyText(text, 'adults')).toBe(text);
    });

    it('simplifies complex words for children', () => {
      const text = 'The celestial object has an approximate diameter of 1000 km.';
      const simplified = simplifyText(text, 'children');

      expect(simplified).toContain('space');
      expect(simplified).toContain('about');
      expect(simplified).toContain('width');
    });

    it('moderately simplifies for teens', () => {
      const text = 'The phenomenon has an approximate magnitude of 5.';
      const simplified = simplifyText(text, 'teens');

      expect(simplified).toContain('about');
      expect(simplified).toContain('event');
      expect(simplified).toContain('size');
    });

    it('replaces multiple complex terms', () => {
      const text = 'The terrestrial atmosphere contains electromagnetic radiation.';
      const simplified = simplifyText(text, 'children');

      expect(simplified).toContain('rocky');
      expect(simplified).toContain('air');
      expect(simplified).toContain('light and energy');
    });
  });

  describe('filterVocabulary', () => {
    const vocabulary = [
      { term: 'Star', definition: 'A luminous ball of gas' },
      { term: 'Supermassive black hole', definition: 'An extremely large black hole with millions to billions of solar masses' },
      { term: 'Orbit', definition: 'The path of an object around another' },
    ];

    it('returns all vocabulary for adults', () => {
      const filtered = filterVocabulary(vocabulary, 'adults');
      expect(filtered).toHaveLength(3);
    });

    it('filters complex terms for children', () => {
      const filtered = filterVocabulary(vocabulary, 'children');
      expect(filtered.length).toBeLessThan(vocabulary.length);
      expect(filtered.some(v => v.term === 'Star')).toBe(true);
    });

    it('allows moderate complexity for teens', () => {
      const filtered = filterVocabulary(vocabulary, 'teens');
      expect(filtered.length).toBeGreaterThan(0);
    });
  });

  describe('calculateComplexity', () => {
    it('calculates low complexity for simple text', () => {
      const text = 'The sun is hot. It is a star. Stars are big.';
      const complexity = calculateComplexity(text);

      expect(complexity.readingLevel).toBeLessThan(5);
      expect(complexity.vocabularyComplexity).toBeLessThan(5);
    });

    it('calculates high complexity for complex text', () => {
      const text = 'The astronomical phenomenon demonstrates extraordinary characteristics with unprecedented magnitude and complexity.';
      const complexity = calculateComplexity(text);

      expect(complexity.readingLevel).toBeGreaterThan(5);
      expect(complexity.vocabularyComplexity).toBeGreaterThan(5);
    });

    it('returns values between 1 and 10', () => {
      const text = 'Some text with various complexity levels and characteristics.';
      const complexity = calculateComplexity(text);

      expect(complexity.readingLevel).toBeGreaterThanOrEqual(1);
      expect(complexity.readingLevel).toBeLessThanOrEqual(10);
      expect(complexity.vocabularyComplexity).toBeGreaterThanOrEqual(1);
      expect(complexity.vocabularyComplexity).toBeLessThanOrEqual(10);
      expect(complexity.conceptDifficulty).toBeGreaterThanOrEqual(1);
      expect(complexity.conceptDifficulty).toBeLessThanOrEqual(10);
    });
  });

  describe('getAgeGroupRecommendation', () => {
    it('recommends children for simple content', () => {
      const complexity = { readingLevel: 3, vocabularyComplexity: 3, conceptDifficulty: 3 };
      expect(getAgeGroupRecommendation(complexity)).toBe('children');
    });

    it('recommends teens for moderate content', () => {
      const complexity = { readingLevel: 6, vocabularyComplexity: 6, conceptDifficulty: 6 };
      expect(getAgeGroupRecommendation(complexity)).toBe('teens');
    });

    it('recommends adults for complex content', () => {
      const complexity = { readingLevel: 9, vocabularyComplexity: 9, conceptDifficulty: 9 };
      expect(getAgeGroupRecommendation(complexity)).toBe('adults');
    });
  });

  describe('formatContentForAge', () => {
    const content = {
      title: 'The Sun',
      facts: [
        'The celestial body has an approximate diameter of 1.4 million km.',
        'The atmosphere is composed of plasma.',
      ],
      didYouKnow: 'The astronomical object contains approximately 99.86% of the solar system mass.',
      vocabulary: [
        { term: 'Plasma', definition: 'An ionized state of matter' },
        { term: 'Supermassive black hole', definition: 'A black hole with millions of solar masses' },
      ],
    };

    it('simplifies content for children', () => {
      const formatted = formatContentForAge(content, 'children');

      expect(formatted.facts[0]).toContain('space');
      expect(formatted.facts[0]).toContain('about');
      expect(formatted.didYouKnow).toContain('about');
    });

    it('filters vocabulary for children', () => {
      const formatted = formatContentForAge(content, 'children');

      expect(formatted.vocabulary!.length).toBeLessThanOrEqual(content.vocabulary!.length);
    });

    it('preserves content for adults', () => {
      const formatted = formatContentForAge(content, 'adults');

      expect(formatted.facts).toEqual(content.facts);
      expect(formatted.vocabulary).toEqual(content.vocabulary);
    });

    it('handles content without vocabulary', () => {
      const contentWithoutVocab = { ...content, vocabulary: undefined };
      const formatted = formatContentForAge(contentWithoutVocab, 'children');

      expect(formatted.vocabulary).toBeUndefined();
    });
  });
});
