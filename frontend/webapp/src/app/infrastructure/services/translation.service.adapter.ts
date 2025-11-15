import { Injectable, Signal } from '@angular/core';
import { ITranslationService } from '@app/application/ports/translation.service.interface';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { TranslationService } from '../../core/services/translation.service';

/**
 * TranslationServiceAdapter
 * Infrastructure adapter that implements ITranslationService interface
 * Wraps the existing TranslationService to provide domain-friendly abstraction
 */
@Injectable({
  providedIn: 'root'
})
export class TranslationServiceAdapter implements ITranslationService {
  constructor(private translationService: TranslationService) {}

  get lang(): Signal<'pt' | 'en'> {
    return this.translationService.lang;
  }

  translate(key: string): string {
    return this.translationService.translate(key);
  }

  setLanguage(lang: 'pt' | 'en'): void {
    this.translationService.setLang(lang);
  }

  getCurrentLanguage(): 'pt' | 'en' {
    return this.translationService.lang();
  }
}
