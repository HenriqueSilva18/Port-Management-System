import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TranslationService {
  lang = signal<'pt' | 'en'>('pt');
  private translations = signal<Record<string, string>>({});

  constructor(private http: HttpClient) {
    const saved = localStorage.getItem('lang') as 'pt' | 'en' | null;
    const initialLang = saved ?? 'pt';
    this.lang.set(initialLang);
    this.loadTranslations(initialLang);
  }

  /** Carrega o ficheiro JSON do idioma */
  async loadTranslations(lang: 'pt' | 'en') {
    const path = `assets/i18n/${lang}.json`;
    try {
      const data = await firstValueFrom(this.http.get<Record<string, string>>(path));
      this.translations.set(data);
    } catch (err) {
      console.error(`Erro ao carregar traduções (${lang}):`, err);
    }
  }

  /** Altera o idioma e recarrega o ficheiro */
  setLang(lang: 'pt' | 'en') {
    this.lang.set(lang);
    localStorage.setItem('lang', lang);
    this.loadTranslations(lang);
  }

  /** Traduz uma chave */
  t(key: string): string {
    return this.translations()[key] ?? key;
  }
}
