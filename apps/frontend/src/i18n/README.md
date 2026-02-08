# Internationalization (i18n)

The Cosmic Explorer Platform supports multiple languages to make space exploration accessible to users worldwide.

## Supported Languages

- 🇺🇸 English (en)
- 🇪🇸 Spanish (es)
- 🇫🇷 French (fr)
- 🇩🇪 German (de)
- 🇨🇳 Chinese (zh)
- 🇯🇵 Japanese (ja)

## Setup

The i18n configuration is automatically initialized when the app starts. Language preference is stored in localStorage and persists across sessions.

## Usage

### In React Components

```tsx
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t } = useTranslation();
  
  return (
    <div>
      <h1>{t('tour.title')}</h1>
      <p>{t('common.loading')}</p>
    </div>
  );
}
```

### With Interpolation

```tsx
const { t } = useTranslation();

// Translation: "Stop {{order}} of {{total}}"
t('tour.stop', { order: 1, total: 5 }); // "Stop 1 of 5"
```

### Changing Language

```tsx
import { useTranslation } from 'react-i18next';

function LanguageButton() {
  const { i18n } = useTranslation();
  
  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('language', lang);
  };
  
  return <button onClick={() => changeLanguage('es')}>Español</button>;
}
```

## Translation Keys

### Common
- `common.loading`, `common.error`, `common.close`, `common.save`, `common.cancel`

### Tours
- `tour.title`, `tour.start`, `tour.play`, `tour.pause`, `tour.restart`
- `tour.difficulty.beginner`, `tour.difficulty.intermediate`, `tour.difficulty.advanced`

### Education
- `education.facts`, `education.vocabulary`, `education.didYouKnow`
- `education.ageGroup.children`, `education.ageGroup.teens`, `education.ageGroup.adults`

### Celestial Objects
- `celestialObjects.sun`, `celestialObjects.earth`, `celestialObjects.mars`, etc.

## Adding New Languages

1. Create a new JSON file in `src/i18n/locales/` (e.g., `pt.json` for Portuguese)
2. Copy the structure from `en.json` and translate all values
3. Import and add to `src/i18n/config.ts`:

```ts
import pt from './locales/pt.json';

const resources = {
  // ... existing languages
  pt: { translation: pt },
};
```

4. Add to the language selector in `LanguageSelector.tsx`

## Best Practices

- Always use translation keys instead of hardcoded strings
- Keep translation keys organized by feature/component
- Use interpolation for dynamic content
- Test all languages to ensure proper layout
- Consider text expansion (some languages are longer than English)
