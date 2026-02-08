import { describe, it, expect, beforeEach } from 'vitest';
import i18n from '../i18n/config';

describe('i18n Configuration', () => {
  beforeEach(() => {
    i18n.changeLanguage('en');
  });

  it('initializes with English as default language', () => {
    expect(i18n.language).toBe('en');
  });

  it('loads English translations', () => {
    expect(i18n.t('common.loading')).toBe('Loading...');
    expect(i18n.t('common.error')).toBe('Error');
    expect(i18n.t('tour.title')).toBe('Guided Tour');
  });

  it('switches to Spanish', async () => {
    await i18n.changeLanguage('es');
    expect(i18n.language).toBe('es');
    expect(i18n.t('common.loading')).toBe('Cargando...');
    expect(i18n.t('tour.title')).toBe('Visita Guiada');
  });

  it('switches to French', async () => {
    await i18n.changeLanguage('fr');
    expect(i18n.language).toBe('fr');
    expect(i18n.t('common.loading')).toBe('Chargement...');
    expect(i18n.t('tour.title')).toBe('Visite Guidée');
  });

  it('switches to German', async () => {
    await i18n.changeLanguage('de');
    expect(i18n.language).toBe('de');
    expect(i18n.t('common.loading')).toBe('Laden...');
    expect(i18n.t('tour.title')).toBe('Geführte Tour');
  });

  it('switches to Chinese', async () => {
    await i18n.changeLanguage('zh');
    expect(i18n.language).toBe('zh');
    expect(i18n.t('common.loading')).toBe('加载中...');
    expect(i18n.t('tour.title')).toBe('导览');
  });

  it('switches to Japanese', async () => {
    await i18n.changeLanguage('ja');
    expect(i18n.language).toBe('ja');
    expect(i18n.t('common.loading')).toBe('読み込み中...');
    expect(i18n.t('tour.title')).toBe('ガイドツアー');
  });

  it('translates celestial object names', async () => {
    await i18n.changeLanguage('ja');
    expect(i18n.t('celestialObjects.sun')).toBe('太陽');
    expect(i18n.t('celestialObjects.earth')).toBe('地球');
    expect(i18n.t('celestialObjects.mars')).toBe('火星');
  });

  it('translates difficulty levels', async () => {
    await i18n.changeLanguage('es');
    expect(i18n.t('tour.difficulty.beginner')).toBe('Principiante');
    expect(i18n.t('tour.difficulty.intermediate')).toBe('Intermedio');
    expect(i18n.t('tour.difficulty.advanced')).toBe('Avanzado');
  });

  it('translates age groups', async () => {
    await i18n.changeLanguage('fr');
    expect(i18n.t('education.ageGroup.children')).toBe('Enfants');
    expect(i18n.t('education.ageGroup.teens')).toBe('Adolescents');
    expect(i18n.t('education.ageGroup.adults')).toBe('Adultes');
  });

  it('handles interpolation', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('tour.stop', { order: 1, total: 5 })).toBe('Stop 1 of 5');
  });

  it('falls back to English for missing translations', async () => {
    await i18n.changeLanguage('invalid-lang');
    expect(i18n.t('common.loading')).toBe('Loading...');
  });

  it('provides all required translation keys', () => {
    const requiredKeys = [
      'common.loading',
      'common.error',
      'common.close',
      'tour.title',
      'tour.start',
      'tour.play',
      'tour.pause',
      'education.facts',
      'education.vocabulary',
      'language.select',
    ];

    requiredKeys.forEach(key => {
      expect(i18n.t(key)).not.toBe(key);
    });
  });
});
