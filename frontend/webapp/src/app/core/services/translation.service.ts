import { Injectable, signal, Signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import ptTranslations from '../../../assets/i18n/pt.json';
import enTranslations from '../../../assets/i18n/en.json';

/**
 * Translation service for the application
 * Provides translation functionality with Portuguese and English support
 * Loads translations from JSON files
 */
@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  private _lang = signal<'pt' | 'en'>('pt');

  private translations: Record<string, Record<string, string>> = {
    pt: ptTranslations,
    en: enTranslations
  };

  get lang(): Signal<'pt' | 'en'> {
    return this._lang.asReadonly();
  }

  translate(key: string): string {
    const currentLang = this._lang();
    return this.translations[currentLang][key] || key;
  }

  t(key: string): string {
    return this.translate(key);
  }

  setLang(lang: 'pt' | 'en'): void {
    this._lang.set(lang);
  }
}
