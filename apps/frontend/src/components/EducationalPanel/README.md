# Educational Panel Component

The Educational Panel provides age-appropriate educational content for celestial objects with contextual information, facts, vocabulary, and visual annotations.

## Features

- **Age-Appropriate Content Filtering**: Automatically simplifies content based on age group (children, teens, adults, all)
- **Tabbed Interface**: Switch between Facts and Vocabulary sections
- **Expandable Content**: Show more/less functionality for long fact lists
- **Did You Know Section**: Highlighted interesting facts with visual emphasis
- **Vocabulary Definitions**: Technical terms with clear definitions
- **Visual Annotations**: Support for adding annotations to celestial objects
- **Multilingual Support**: Fully integrated with i18n for multiple languages

## Usage

```tsx
import { EducationalPanel } from './components/EducationalPanel';

const content = {
  title: 'The Sun',
  facts: [
    'The Sun is 4.6 billion years old',
    'It contains 99.86% of solar system mass',
  ],
  didYouKnow: 'The Sun is so large that 1.3 million Earths could fit inside it!',
  vocabulary: [
    { term: 'Plasma', definition: 'A state of matter where gas is ionized' },
  ],
};

<EducationalPanel
  content={content}
  objectId="sun"
  ageGroup="children"
  showAnnotations={true}
/>
```

## Props

- `content`: Educational content object with title, facts, didYouKnow, and vocabulary
- `objectId`: Identifier for the celestial object
- `ageGroup`: Target age group ('children' | 'teens' | 'adults' | 'all')
- `showAnnotations`: Whether to display the annotations button (default: true)

## Content Filtering

The component uses the `contentFilter` utility to:
- Simplify complex vocabulary for younger audiences
- Filter out overly complex vocabulary terms
- Adjust reading level based on age group
- Maintain educational value while ensuring comprehension
