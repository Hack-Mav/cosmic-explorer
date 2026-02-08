# Educational Features - Cosmic Explorer Platform

This document provides an overview of the educational features implemented in the Cosmic Explorer Platform.

## Overview

The educational features make space exploration accessible and engaging for users of all ages and backgrounds through:

1. **Guided Tours** - Step-by-step journeys through space with educational content
2. **Educational Content Panels** - Age-appropriate information with facts and vocabulary
3. **Multilingual Support** - Content available in 6 languages
4. **Content Filtering** - Automatic simplification based on age group

## Components

### 1. TourGuide Component

**Location**: `src/components/Tours/TourGuide.tsx`

**Features**:
- Step-by-step navigation through celestial objects
- Auto-play with configurable timing
- Progress tracking and resume functionality
- Waypoint visualization with completion status
- Integration with 3D viewer for camera positioning

**Usage**:
```tsx
<TourGuide
  tourId="tour-solar-system"
  onClose={() => setShowTour(false)}
  onWaypointChange={(waypoint, index) => {
    // Update 3D viewer camera position
  }}
  onComplete={() => {
    // Handle tour completion
  }}
/>
```

**Pre-built Tours**:
- **Tour the Solar System** (Beginner) - 15 min journey through all planets
- **Exploring Black Holes** (Advanced) - 12 min deep dive into black holes
- **Journey to the Moon** (Beginner) - 10 min lunar exploration

### 2. EducationalPanel Component

**Location**: `src/components/EducationalPanel/EducationalPanel.tsx`

**Features**:
- Tabbed interface (Facts / Vocabulary)
- Age-appropriate content filtering
- Expandable fact lists
- "Did You Know" highlighted sections
- Visual annotation support
- Multilingual content

**Usage**:
```tsx
<EducationalPanel
  content={{
    title: 'The Sun',
    facts: ['Fact 1', 'Fact 2'],
    didYouKnow: 'Interesting fact',
    vocabulary: [{ term: 'Plasma', definition: '...' }]
  }}
  objectId="sun"
  ageGroup="children"
  showAnnotations={true}
/>
```

**Age Groups**:
- **Children** (≤10 years) - Simplified vocabulary, shorter sentences
- **Teens** (11-17 years) - Moderate complexity
- **Adults** (18+ years) - Full technical content
- **All** - No filtering applied

### 3. LanguageSelector Component

**Location**: `src/components/LanguageSelector/LanguageSelector.tsx`

**Features**:
- Dropdown language selection
- Flag icons for visual identification
- Persistent language preference
- Real-time UI updates

**Supported Languages**:
- 🇺🇸 English (en)
- 🇪🇸 Spanish (es)
- 🇫🇷 French (fr)
- 🇩🇪 German (de)
- 🇨🇳 Chinese (zh)
- 🇯🇵 Japanese (ja)

### 4. Content Filter Utility

**Location**: `src/utils/contentFilter.ts`

**Functions**:

- `isContentAppropriate(complexity, ageGroup)` - Checks if content matches age group
- `simplifyText(text, ageGroup)` - Simplifies vocabulary for younger audiences
- `filterVocabulary(vocabulary, ageGroup)` - Removes overly complex terms
- `calculateComplexity(text)` - Analyzes text complexity
- `getAgeGroupRecommendation(complexity)` - Suggests appropriate age group
- `formatContentForAge(content, ageGroup)` - Applies all filters to content

**Example**:
```tsx
import { formatContentForAge } from './utils/contentFilter';

const content = {
  title: 'Black Holes',
  facts: ['Complex astronomical phenomenon...'],
  vocabulary: [{ term: 'Event Horizon', definition: '...' }]
};

const childFriendly = formatContentForAge(content, 'children');
// Result: Simplified vocabulary, shorter sentences, filtered terms
```

## Internationalization (i18n)

### Configuration

**Location**: `src/i18n/config.ts`

The i18n system uses `react-i18next` and automatically:
- Loads user's preferred language from localStorage
- Falls back to English if translation missing
- Supports interpolation for dynamic content

### Translation Files

**Location**: `src/i18n/locales/`

Each language has a JSON file with organized translation keys:

```json
{
  "common": { "loading": "Loading...", "error": "Error" },
  "tour": { "title": "Guided Tour", "play": "Play" },
  "education": { "facts": "Facts", "vocabulary": "Vocabulary" },
  "celestialObjects": { "sun": "Sun", "earth": "Earth" }
}
```

### Usage in Components

```tsx
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t, i18n } = useTranslation();
  
  return (
    <div>
      <h1>{t('tour.title')}</h1>
      <p>{t('tour.stop', { order: 1, total: 5 })}</p>
      <button onClick={() => i18n.changeLanguage('es')}>
        Español
      </button>
    </div>
  );
}
```

## Educational Tours Data

**Location**: `src/data/educationalTours.ts`

Tours include:
- Waypoint coordinates and camera positions
- Educational content for each stop
- Facts, vocabulary, and "Did You Know" sections
- Difficulty levels and age group recommendations
- Estimated duration and learning objectives

**Tour Structure**:
```typescript
{
  id: 'tour-solar-system',
  title: 'Tour the Solar System',
  difficulty: 'beginner',
  ageGroup: 'all',
  estimatedDuration: 15,
  learningObjectives: ['Understand solar system structure', ...],
  waypoints: [
    {
      objectId: 'sun',
      order: 0,
      duration: 120,
      description: 'Our journey begins at the Sun...',
      educationalContent: {
        title: 'The Sun: Our Star',
        facts: ['The Sun contains 99.86% of solar system mass', ...],
        didYouKnow: 'Fun fact about the Sun',
        vocabulary: [{ term: 'Plasma', definition: '...' }]
      },
      viewState: { position: {...}, zoom: 1, orientation: {...} }
    }
  ]
}
```

## Testing

All educational features have comprehensive test coverage:

### Test Files
- `src/components/EducationalPanel/__tests__/EducationalPanel.test.tsx` (11 tests)
- `src/components/LanguageSelector/__tests__/LanguageSelector.test.tsx` (7 tests)
- `src/components/Tours/__tests__/TourGuide.test.tsx` (9 tests)
- `src/utils/__tests__/contentFilter.test.ts` (21 tests)
- `src/__tests__/i18n.test.ts` (13 tests)
- `src/__tests__/educationalFeatures.integration.test.tsx` (10 tests)

**Total**: 71 tests covering all educational features

### Running Tests

```bash
# Run all tests
npm test

# Run educational feature tests only
npm test -- src/components/EducationalPanel src/components/LanguageSelector src/utils/__tests__/contentFilter.test.ts src/__tests__/i18n.test.ts src/__tests__/educationalFeatures.integration.test.tsx
```

## Accessibility

All components follow accessibility best practices:
- Semantic HTML elements
- ARIA labels for interactive elements
- Keyboard navigation support
- Screen reader friendly content
- Color contrast compliance
- Responsive design for all devices

## Future Enhancements

Potential improvements for educational features:
1. Audio narration for tours
2. Interactive quizzes and assessments
3. Achievement badges and progress tracking
4. User-generated educational content
5. AR/VR support for immersive learning
6. Collaborative learning features
7. Teacher dashboard for classroom use
8. Printable fact sheets and worksheets
9. Video integration for complex concepts
10. Adaptive learning paths based on user progress

## Resources

- [i18next Documentation](https://www.i18next.com/)
- [React i18next](https://react.i18next.com/)
- [Web Content Accessibility Guidelines (WCAG)](https://www.w3.org/WAI/WCAG21/quickref/)
- [NASA Educational Resources](https://www.nasa.gov/stem/)
- [ESA Education](https://www.esa.int/Education)
