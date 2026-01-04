import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import { lucideCheckCircle, lucideXCircle, lucideClock } from '@ng-icons/lucide';
import { UsersService } from '@app/core/services/users.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-admin-gdpr',
  standalone: true,
  imports: [CommonModule, NgIconComponent],
  providers: [
    provideIcons({ lucideCheckCircle, lucideXCircle, lucideClock })
  ],
  template: `
    <div class="container mx-auto p-6 max-w-6xl space-y-8">
      <h1 class="text-3xl font-bold tracking-tight mb-6">{{ t.translate('DATA_RIGHTS.ADMIN_TITLE') }}</h1>

      <div class="rounded-xl border bg-card text-card-foreground shadow">
        <div class="p-6">
          <table class="w-full text-sm caption-bottom">
            <thead class="[&_tr]:border-b">
              <tr class="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('DATA_RIGHTS.TABLE_DATE') }}</th>
                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('email') }}</th>
                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('DATA_RIGHTS.TABLE_TYPE') }}</th>
                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('DATA_RIGHTS.DETAILS_LABEL') }}</th>
                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('DATA_RIGHTS.TABLE_STATUS') }}</th>
                <th class="h-12 px-4 text-right align-middle font-medium text-muted-foreground">{{ t.translate('actions') }}</th>
              </tr>
            </thead>
            <tbody class="[&_tr:last-child]:border-0">
              <tr *ngFor="let req of requests" class="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                <td class="p-4 align-middle">{{ req.createdAt | date:'short' }}</td>
                <td class="p-4 align-middle font-mono text-xs">{{ req.userEmail || req.userId }}</td>
                <td class="p-4 align-middle font-semibold">{{ translateType(req.type) }}</td>
                <td class="p-4 align-middle max-w-xs truncate" [title]="req.data">{{ req.data }}</td>
                 <td class="p-4 align-middle">
                    <span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                          [class.bg-blue-100]="req.status === 'PENDING'" [class.text-blue-800]="req.status === 'PENDING'"
                          [class.bg-green-100]="req.status === 'COMPLETED'" [class.text-green-800]="req.status === 'COMPLETED'"
                          [class.bg-red-100]="req.status === 'REJECTED'" [class.text-red-800]="req.status === 'REJECTED'">
                        {{ translateStatus(req.status) }}
                    </span>
                </td>
                <td class="p-4 align-middle text-right">
                  <div class="flex justify-end gap-2" *ngIf="req.status === 'PENDING'">
                    <button (click)="updateStatus(req.id, 'COMPLETED')" class="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background bg-green-600 text-white hover:bg-green-700 h-8 w-8" [title]="t.translate('approve')">
                       <ng-icon name="lucideCheckCircle" class="h-4 w-4"></ng-icon>
                    </button>
                    <button (click)="updateStatus(req.id, 'REJECTED')" class="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background bg-red-600 text-white hover:bg-red-700 h-8 w-8" [title]="t.translate('reject')">
                       <ng-icon name="lucideXCircle" class="h-4 w-4"></ng-icon>
                    </button>
                  </div>
                </td>
              </tr>
              <tr *ngIf="requests.length === 0">
                <td colspan="6" class="p-4 text-center text-muted-foreground">{{ t.translate('DATA_RIGHTS.NO_REQUESTS') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminGdprComponent implements OnInit {
  private http = inject(HttpClient);
  private usersService = inject(UsersService);
  t = inject(TRANSLATION_SERVICE_TOKEN);

  requests: any[] = [];
  apiUrl = `${environment.oemBackendUrl}/api/gdpr/admin`;

  ngOnInit() {
    this.fetchData();
  }

  fetchData() {
    forkJoin({
      requests: this.http.get<any[]>(`${this.apiUrl}/requests`),
      users: this.usersService.getAllUsers()
    }).subscribe({
      next: ({ requests, users }) => {
        const userMap = new Map(users.map(u => [u.id, u.email]));
        this.requests = requests.map(req => ({
          ...req,
          userEmail: userMap.get(req.userId) || 'Unknown'
        }));
      },
      error: (err) => console.error('Failed to fetch data', err)
    });
  }

  translateType(type: string): string {
    const typeKey = `DATA_RIGHTS.TYPE_${type.toUpperCase()}`;
    const translated = this.t.translate(typeKey);
    // If no translation found (returns the key), fallback to original type
    return translated === typeKey ? type : translated;
  }

  translateStatus(status: string): string {
    const statusKey = `DATA_RIGHTS.STATUS_${status.toUpperCase()}`;
    const translated = this.t.translate(statusKey);
    // If no translation found (returns the key), fallback to original status
    return translated === statusKey ? status : translated;
  }

  updateStatus(id: string, status: string) {
    if (!confirm(`Are you sure you want to mark this request as ${status}?`)) return;

    this.http.put(`${this.apiUrl}/request/${id}`, { status }).subscribe({
      next: () => this.fetchData(),
      error: (err) => alert('Failed to update status')
    });
  }
}
