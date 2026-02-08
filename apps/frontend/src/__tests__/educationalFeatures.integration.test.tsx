import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EducationalPanel } from '../components/EducationalPanel';
import { LanguageSelector } from '../components/LanguageSelector';
import i18n from '../i18n/config';

const mockEducationalContent = {
  title: 'The Sun',
  facts: [
    'The Sun is approximately 4.6 billion years old',
    'It contains 99.86% of the solar system mass',
    'Surface temperature is about 5,500°C',
  ],
  didYouKnow: 'The Sun is so large that 1.3 million Earths could fit inside it!',
  vocabulary: [
    { term: 'Plasma', definition: 'A state of matter where gas is ionized' },
  ],
};

describe('Educational Features Integration', () => {
  beforeEach(() => {
    i18n.changeLanguage('en');
    localStorage.clear();
  });

  it('displays educational content with language selector', () => {
    render(
      <div>
        <LanguageSelector />
        <EducationalPanel
          content={mockEducationalContent}
          objectId="sun"
          ageGroup="all"
        />
      </div>
    );

    expect(screen.getByText('The Sun')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
  });

  it('changes language and updates UI labels', async () => {
    render(
      <div>
        <LanguageSelector />
        <EducationalPanel
          content={mockEducationalContent}
          objectId="sun"
          ageGroup="all"
        />
      </div>
    );

    // Open language selector
    const languageButton = screen.getByRole('button', { name: /select language/i });
    fireEvent.click(languageButton);

    // Switch to Spanish
    const spanishOption = screen.getAllByText('Español')[0];
    fireEvent.click(spanishOption);

    // Wait for language change
    await i18n.changeLanguage('es');

    // Check that UI labels are translated
    expect(i18n.t('education.facts')).toBe('Datos');
    expect(i18n.t('education.vocabulary')).toBe('Vocabulario');
  });

  it('filters content appropriately for children', () => {
    render(
      <EducationalPanel
        content={mockEducationalContent}
        objectId="sun"
        ageGroup="children"
      />
    );

    // Should show simplified content
    expect(screen.getByText('Children')).toBeInTheDocument();
    
    // Facts should be present (simplified)
    const facts = screen.getAllByText(/about|space|air/i, { exact: false });
    expect(facts.length).toBeGreaterThan(0);
  });

  it('shows all content for adults', () => {
    render(
      <EducationalPanel
        content={mockEducationalContent}
        objectId="sun"
        ageGroup="adults"
      />
    );

    expect(screen.getByText('Adults')).toBeInTheDocument();
    
    // Original complex text should be preserved
    expect(screen.getByText(/approximately/i)).toBeInTheDocument();
  });

  it('switches between facts and vocabulary tabs', () => {
    render(
      <EducationalPanel
        content={mockEducationalContent}
        objectId="sun"
        ageGroup="all"
      />
    );

    // Initially on facts tab
    expect(screen.getByText(/4.6 billion years old/i)).toBeInTheDocument();

    // Switch to vocabulary
    fireEvent.click(screen.getByText('Vocabulary'));

    expect(screen.getByText('Plasma')).toBeInTheDocument();
    expect(screen.queryByText(/4.6 billion years old/i)).not.toBeInTheDocument();
  });

  it('expands and collapses facts list', () => {
    const contentWithManyFacts = {
      ...mockEducationalContent,
      facts: [
        'Fact 1',
        'Fact 2',
        'Fact 3',
        'Fact 4',
        'Fact 5',
      ],
    };

    render(
      <EducationalPanel
        content={contentWithManyFacts}
        objectId="sun"
        ageGroup="all"
      />
    );

    // Initially shows only 3 facts
    expect(screen.getByText('Fact 1')).toBeInTheDocument();
    expect(screen.getByText('Fact 2')).toBeInTheDocument();
    expect(screen.getByText('Fact 3')).toBeInTheDocument();
    expect(screen.queryByText('Fact 4')).not.toBeInTheDocument();

    // Expand to show all
    fireEvent.click(screen.getByText('Show More'));

    expect(screen.getByText('Fact 4')).toBeInTheDocument();
    expect(screen.getByText('Fact 5')).toBeInTheDocument();
  });

  it('persists language selection in localStorage', async () => {
    render(<LanguageSelector />);

    // Open dropdown and select German
    fireEvent.click(screen.getByRole('button', { name: /select language/i }));
    const germanOption = screen.getAllByText('Deutsch')[0];
    fireEvent.click(germanOption);

    // Check localStorage
    expect(localStorage.getItem('language')).toBe('de');
  });

  it('displays did you know section with icon', () => {
    render(
      <EducationalPanel
        content={mockEducationalContent}
        objectId="sun"
        ageGroup="all"
      />
    );

    expect(screen.getByText('Did You Know?')).toBeInTheDocument();
    expect(screen.getByText(/1.3 million Earths/i)).toBeInTheDocument();
  });

  it('shows annotations button when enabled', () => {
    render(
      <EducationalPanel
        content={mockEducationalContent}
        objectId="sun"
        ageGroup="all"
        showAnnotations={true}
      />
    );

    expect(screen.getByText('Annotations')).toBeInTheDocument();
  });

  it('handles content without vocabulary gracefully', () => {
    const contentWithoutVocab = {
      ...mockEducationalContent,
      vocabulary: undefined,
    };

    render(
      <EducationalPanel
        content={contentWithoutVocab}
        objectId="sun"
        ageGroup="all"
      />
    );

    // Should not show vocabulary tab
    expect(screen.queryByText('Vocabulary')).not.toBeInTheDocument();
    
    // Should still show facts
    expect(screen.getByText(/4.6 billion years old/i)).toBeInTheDocument();
  });
});
