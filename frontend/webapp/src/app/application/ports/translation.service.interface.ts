import { Signal, InjectionToken } from '@angular/core';

/**
 * ITranslationService
 * Port interface for translation/internationalization services
 * Defines the contract for language management and text translation
 */
export interface ITranslationService {
  /**
   * Current language signal
   */
  readonly lang: Signal<'pt' | 'en'>;

  /**
   * Translate a key to the current language
   * @param key - Translation key
   * @returns Translated string or the key itself if translation not found
   */
  translate(key: string): string;

  /**
   * Set the current language
   * @param lang - Language code ('pt' or 'en')
   */
  setLanguage(lang: 'pt' | 'en'): void;

  /**
   * Get the current language
   * @returns Current language code
   */
  getCurrentLanguage(): 'pt' | 'en';
}

/**
 * Injection token for ITranslationService
 */
export const TRANSLATION_SERVICE_TOKEN = new InjectionToken<ITranslationService>('ITranslationService');
