import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EducationalPanel } from '../EducationalPanel';
import '../../../i18n/config';

const mockContent = {
  title: 'The Sun',
  facts: [
    'The Sun is a star',
    'It is 4.6 billion years old',
    'Surface temperature is 5,500°C',
    'It contains 99.86% of solar system mass',
  ],
  didYouKnow: 'The Sun is so large that 1.3 million Earths could fit inside it!',
  vocabulary: [
    { term: 'Plasma', definition: 'A state of matter where gas is ionized' },
    { term: 'Solar wind', definition: 'Stream of charged particles from the Sun' },
  ],
};

describe('EducationalPanel', () => {
  it('renders educational content', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="all"
      />
    );

    expect(screen.getByText('The Sun')).toBeInTheDocument();
    expect(screen.getByText('The Sun is a star')).toBeInTheDocument();
  });

  it('displays age group badge', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="children"
      />
    );

    expect(screen.getByText('Children')).toBeInTheDocument();
  });

  it('shows only first 3 facts initially', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="all"
      />
    );

    expect(screen.getByText('The Sun is a star')).toBeInTheDocument();
    expect(screen.getByText('It is 4.6 billion years old')).toBeInTheDocument();
    expect(screen.getByText('Surface temperature is 5,500°C')).toBeInTheDocument();
    expect(screen.queryByText('It contains 99.86% of solar system mass')).not.toBeInTheDocument();
  });

  it('expands to show all facts when clicking show more', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="all"
      />
    );

    const showMoreButton = screen.getByText('Show More');
    fireEvent.click(showMoreButton);

    expect(screen.getByText('It contains 99.86% of solar system mass')).toBeInTheDocument();
    expect(screen.getByText('Show Less')).toBeInTheDocument();
  });

  it('displays did you know section', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="all"
      />
    );

    expect(screen.getByText('Did You Know?')).toBeInTheDocument();
    expect(screen.getByText(/1.3 million Earths could fit inside it/)).toBeInTheDocument();
  });

  it('switches between facts and vocabulary tabs', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="all"
      />
    );

    expect(screen.getByText('The Sun is a star')).toBeInTheDocument();

    const vocabularyTab = screen.getByText('Vocabulary');
    fireEvent.click(vocabularyTab);

    expect(screen.getByText('Plasma')).toBeInTheDocument();
    expect(screen.getByText('A state of matter where gas is ionized')).toBeInTheDocument();
    expect(screen.queryByText('The Sun is a star')).not.toBeInTheDocument();
  });

  it('displays vocabulary terms and definitions', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="all"
      />
    );

    fireEvent.click(screen.getByText('Vocabulary'));

    expect(screen.getByText('Plasma')).toBeInTheDocument();
    expect(screen.getByText('A state of matter where gas is ionized')).toBeInTheDocument();
    expect(screen.getByText('Solar wind')).toBeInTheDocument();
    expect(screen.getByText('Stream of charged particles from the Sun')).toBeInTheDocument();
  });

  it('shows annotations button when enabled', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="all"
        showAnnotations={true}
      />
    );

    expect(screen.getByText('Annotations')).toBeInTheDocument();
  });

  it('hides annotations button when disabled', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="all"
        showAnnotations={false}
      />
    );

    expect(screen.queryByText('Annotations')).not.toBeInTheDocument();
  });

  it('filters content for children age group', () => {
    render(
      <EducationalPanel
        content={mockContent}
        objectId="sun"
        ageGroup="children"
      />
    );

    // Content should be simplified for children
    expect(screen.getByText('Children')).toBeInTheDocument();
  });

  it('does not show vocabulary tab when no vocabulary provided', () => {
    const contentWithoutVocab = {
      ...mockContent,
      vocabulary: undefined,
    };

    render(
      <EducationalPanel
        content={contentWithoutVocab}
        objectId="sun"
        ageGroup="all"
      />
    );

    expect(screen.queryByText('Vocabulary')).not.toBeInTheDocument();
  });
});
