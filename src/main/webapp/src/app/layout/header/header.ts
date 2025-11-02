import { Component, inject } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { CommonModule } from '@angular/common';
import { TranslationService } from '../../core/translation.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, MatToolbarModule, MatSlideToggleModule],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})
export class Header {
  t = inject(TranslationService);

  get isEnglish(): boolean {
    return this.t.lang() === 'en';
  }

  toggleLanguage(event: any) {
    const newLang = event.checked ? 'en' : 'pt';
    this.t.setLang(newLang);
  }

}
