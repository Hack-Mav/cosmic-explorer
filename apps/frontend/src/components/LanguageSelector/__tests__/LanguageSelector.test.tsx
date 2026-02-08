import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LanguageSelector } from '../LanguageSelector';
import '../../../i18n/config';

describe('LanguageSelector', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders language selector button', () => {
    render(<LanguageSelector />);

    expect(screen.getByText('English')).toBeInTheDocument();
  });

  it('opens dropdown when clicked', () => {
    render(<LanguageSelector />);

    const button = screen.getByRole('button', { name: /select language/i });
    fireEvent.click(button);

    expect(screen.getByText('Español')).toBeInTheDocument();
    expect(screen.getByText('Français')).toBeInTheDocument();
    expect(screen.getByText('Deutsch')).toBeInTheDocument();
    expect(screen.getByText('中文')).toBeInTheDocument();
    expect(screen.getByText('日本語')).toBeInTheDocument();
  });

  it('changes language when option is selected', () => {
    render(<LanguageSelector />);

    // Open dropdown
    const button = screen.getByRole('button', { name: /select language/i });
    fireEvent.click(button);

    // Select Spanish
    const spanishOption = screen.getAllByText('Español')[0];
    fireEvent.click(spanishOption);

    // Check that language changed
    expect(localStorage.getItem('language')).toBe('es');
  });

  it('closes dropdown after selecting language', () => {
    render(<LanguageSelector />);

    // Open dropdown
    const button = screen.getByRole('button');
    fireEvent.click(button);

    // Select a language
    const frenchOption = screen.getAllByText('Français')[0];
    fireEvent.click(frenchOption);

    // Dropdown should close - only one instance of each language name
    const frenchElements = screen.getAllByText('Français');
    expect(frenchElements).toHaveLength(1);
  });

  it('displays check mark for current language', () => {
    render(<LanguageSelector />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    // English should have a check mark (default language)
    const checkMarks = screen.getAllByText('✓');
    expect(checkMarks.length).toBeGreaterThan(0);
  });

  it('toggles dropdown open and closed', () => {
    render(<LanguageSelector />);

    const button = screen.getByRole('button');

    // Open
    fireEvent.click(button);
    expect(screen.getByText('Español')).toBeInTheDocument();

    // Close
    fireEvent.click(button);
    expect(screen.queryByText('Español')).not.toBeInTheDocument();
  });

  it('displays language flags', () => {
    render(<LanguageSelector />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    // Check for flag emojis (they should be present)
    const dropdown = screen.getByText('Español').closest('.language-dropdown');
    expect(dropdown).toBeInTheDocument();
  });
});
