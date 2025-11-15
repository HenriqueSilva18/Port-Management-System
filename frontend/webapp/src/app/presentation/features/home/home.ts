import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrganizationService } from '../../../core/organization.service';
import { OrganizationDto } from '../../../api/models/organization-dto';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h1>{{ t.translate('home') }}</h1>

    <p *ngIf="loading()">{{ t.translate('loading') }}</p>
    <p *ngIf="error()" style="color:crimson">{{ t.translate('error') }}</p>

    <ul>
      <li *ngFor="let o of data()">
        <b>{{ o?.legalName }}</b> — {{ o?.taxNumber }}
      </li>
    </ul>
  `
})
export class Home implements OnInit {
  private svc = inject(OrganizationService);
  t = inject(TRANSLATION_SERVICE_TOKEN); // ✅ injeta o tradutor

  data = signal<OrganizationDto[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (d: any) => {
        this.data.set(d ?? []);
        this.loading.set(false);
      },
      error: (e: any) => {
        this.error.set(e?.message ?? this.t.translate('error'));
        this.loading.set(false);
      }
    });
  }
}
