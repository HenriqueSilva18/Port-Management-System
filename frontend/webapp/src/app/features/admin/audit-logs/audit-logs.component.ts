import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AuditLogsService, AuditLog, AuditEventType, AuditLogStatistics, VveUpdateLog } from '@app/core/services/audit-logs.service';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import {
  lucideCheckCircle,
  lucideXCircle,
  lucideFilter,
  lucideRefreshCw,
  lucideShieldAlert,
  lucideActivity,
  lucideUsers,
  lucideChevronLeft,
  lucideChevronRight
} from '@ng-icons/lucide';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIconComponent],
  providers: [
    provideIcons({
      lucideCheckCircle,
      lucideXCircle,
      lucideFilter,
      lucideRefreshCw,
      lucideShieldAlert,
      lucideActivity,
      lucideUsers,
      lucideChevronLeft,
      lucideChevronRight
    })
  ],
  template: `
    <div class="container mx-auto p-6 max-w-7xl space-y-6">
      <!-- Header -->
      <div class="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 class="text-3xl font-bold tracking-tight">{{ t.translate('AUDIT_LOGS.TITLE') }}</h1>
          <p class="text-muted-foreground mt-1">{{ t.translate('audit_logs_desc') }}</p>
        </div>
        <button 
          (click)="activeTab() === 'system' ? loadData() : loadVveLogs()" 
          class="inline-flex items-center gap-2 px-4 py-2 rounded-md border bg-background hover:bg-muted transition-colors"
          [disabled]="loading()">
          <ng-icon name="lucideRefreshCw" class="h-4 w-4" [class.animate-spin]="loading()"></ng-icon>
          {{ t.translate('refresh') }}
        </button>
      </div>

      <!-- Tabs -->
      <div class="border-b">
        <nav class="-mb-px flex space-x-8" aria-label="Tabs">
          <button 
            [class]="activeTab() === 'system' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:border-gray-300 hover:text-gray-700'" 
            class="whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors" 
            (click)="onTabChange('system')">
             {{ t.translate('AUDIT_LOGS.TAB_SYSTEM') }}
          </button>
          <button 
            [class]="activeTab() === 'vve' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:border-gray-300 hover:text-gray-700'" 
            class="whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors" 
            (click)="onTabChange('vve')">
             {{ t.translate('AUDIT_LOGS.TAB_VVE') }}
          </button>
        </nav>
      </div>

      <!-- System Logs Section -->
      @if (activeTab() === 'system') {
        <!-- Filters -->
        <div class="rounded-xl border bg-card p-4">
          <div class="flex items-center gap-4 flex-wrap">
            <div class="flex items-center gap-2">
              <ng-icon name="lucideFilter" class="h-4 w-4 text-muted-foreground"></ng-icon>
              <span class="text-sm font-medium">{{ t.translate('AUDIT_LOGS.EVENT_TYPE') }}:</span>
            </div>
            <select 
              [(ngModel)]="selectedEventType"
              (change)="onFilterChange()"
              class="px-3 py-2 rounded-md border bg-background text-sm">
              <option value="">{{ t.translate('all') }}</option>
              <option value="access_attempt">{{ t.translate('AUDIT_LOGS.EVENT_ACCESS_ATTEMPT') }}</option>
              <option value="resource_created">{{ t.translate('AUDIT_LOGS.EVENT_RESOURCE_CREATED') }}</option>
            </select>
          </div>
        </div>

        <!-- System Logs Table -->
        <div class="rounded-xl border bg-card text-card-foreground shadow">
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="border-b bg-muted/50">
                <tr>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.TIMESTAMP') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.EVENT_TYPE') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.USER') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.RESOURCE') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.ACTION') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.RESULT') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (log of paginatedLogs(); track log.id) {
                  <tr class="border-b transition-colors hover:bg-muted/50">
                    <td class="p-4 align-middle font-mono text-xs">{{ log.timestamp | date:'short' }}</td>
                    <td class="p-4 align-middle">
                      <span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                            [ngClass]="getEventTypeClass(log.eventType)">
                        {{ translateEventType(log.eventType) }}
                      </span>
                    </td>
                    <td class="p-4 align-middle">{{ log.username || log.role || log.userId || '-' }}</td>
                    <td class="p-4 align-middle">
                      @if (log.resourceType || log.resourceId) {
                        <span class="text-xs">
                          <span class="font-medium">{{ log.resourceType || '-' }}</span>
                          @if (log.resourceId) {
                            <span class="text-muted-foreground"> / {{ log.resourceId }}</span>
                          }
                        </span>
                      } @else {
                        <span class="text-muted-foreground">-</span>
                      }
                    </td>
                    <td class="p-4 align-middle max-w-xs truncate" [title]="log.action">{{ log.action }}</td>
                    <td class="p-4 align-middle">
                      <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                            [class.bg-green-100]="log.result === 'success'" 
                            [class.text-green-800]="log.result === 'success'"
                            [class.bg-red-100]="log.result === 'failure'" 
                            [class.text-red-800]="log.result === 'failure'">
                        <ng-icon [name]="log.result === 'success' ? 'lucideCheckCircle' : 'lucideXCircle'" class="h-3 w-3"></ng-icon>
                        {{ translateResult(log.result) }}
                      </span>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="p-8 text-center text-muted-foreground">
                      {{ t.translate('AUDIT_LOGS.NO_LOGS') }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- VVE Logs Section -->
      @if (activeTab() === 'vve') {
        <div class="rounded-xl border bg-card text-card-foreground shadow">
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="border-b bg-muted/50">
                <tr>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.TIMESTAMP') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.VVE_ID') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.UPDATE_TYPE') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.AUTHOR') }}</th>
                  <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('AUDIT_LOGS.CHANGES') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (log of paginatedVveLogs(); track log.id) {
                  <tr class="border-b transition-colors hover:bg-muted/50">
                    <td class="p-4 align-middle font-mono text-xs">{{ log.timestamp | date:'short' }}</td>
                    <td class="p-4 align-middle font-mono text-xs">{{ log.vveId }}</td>
                    <td class="p-4 align-middle">
                      <span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-blue-100 text-blue-800">
                        {{ log.updateType }}
                      </span>
                    </td>
                    <td class="p-4 align-middle">{{ log.author.username || log.author.role || '-' }}</td>
                    <td class="p-4 align-middle">
                      <div class="text-xs max-w-md overflow-hidden">
                        <div class="font-medium text-green-600 mb-1" *ngIf="log.newValues && (log.newValues | json) !== '{}'">New: {{ log.newValues | json }}</div>
                        <div class="text-red-600" *ngIf="log.previousValues && (log.previousValues | json) !== '{}'">Old: {{ log.previousValues | json }}</div>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="p-8 text-center text-muted-foreground">
                      {{ t.translate('AUDIT_LOGS.NO_VVE_LOGS') }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- Pagination (Shared) -->
      @if ((activeTab() === 'system' && logs().length > 0) || (activeTab() === 'vve' && vveLogs().length > 0)) {
        <div class="flex items-center justify-between flex-wrap gap-4">
          <!-- Page Size -->
          <div class="flex items-center gap-2">
            <span class="text-sm text-muted-foreground">{{ t.translate('rows_per_page') }}:</span>
            <select 
              [(ngModel)]="pageSize"
              (change)="onPageSizeChange()"
              class="px-2 py-1 rounded-md border bg-background text-sm w-20">
              @for (size of pageSizeOptions; track size) {
                <option [value]="size">{{ size }}</option>
              }
            </select>
          </div>

          <!-- Page Info -->
          <div class="text-sm text-muted-foreground">
            {{ t.translate('showing') }} {{ pageInfo().start }} - {{ pageInfo().end }} {{ t.translate('of') }} {{ pageInfo().total }}
          </div>

          <!-- Page Navigation -->
          <div class="flex items-center gap-1">
            <button 
              (click)="prevPage()"
              [disabled]="currentPage() === 1"
              class="inline-flex items-center justify-center h-9 w-9 rounded-md border bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed">
              <ng-icon name="lucideChevronLeft" class="h-4 w-4"></ng-icon>
            </button>

            @for (page of visiblePages(); track page) {
              @if (page === '...') {
                <span class="px-2 text-muted-foreground">...</span>
              } @else {
                <button 
                  (click)="goToPage(+page)"
                  class="inline-flex items-center justify-center h-9 w-9 rounded-md border text-sm font-medium"
                  [class.bg-primary]="currentPage() === +page"
                  [class.text-primary-foreground]="currentPage() === +page"
                  [class.bg-background]="currentPage() !== +page"
                  [class.hover:bg-muted]="currentPage() !== +page"
                  [style.background-color]="currentPage() === +page ? '#123332' : ''"
                  [style.color]="currentPage() === +page ? 'white' : ''">
                  {{ page }}
                </button>
              }
            }

            <button 
              (click)="nextPage()"
              [disabled]="currentPage() === totalPages() || totalPages() === 0"
              class="inline-flex items-center justify-center h-9 w-9 rounded-md border bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed">
              <ng-icon name="lucideChevronRight" class="h-4 w-4"></ng-icon>
            </button>
          </div>
        </div>
      }

      <!-- Error Message -->
      @if (error()) {
        <div class="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          {{ error() }}
        </div>
      }
    </div>
  `
})
export class AuditLogsComponent implements OnInit {
  private auditLogsService = inject(AuditLogsService);
  t = inject(TRANSLATION_SERVICE_TOKEN);

  logs = signal<AuditLog[]>([]);
  vveLogs = signal<VveUpdateLog[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  selectedEventType = '';
  activeTab = signal<'system' | 'vve'>('system');

  // Pagination
  pageSize = 10;
  pageSizeOptions = [10, 25, 50, 100];
  currentPage = signal(1);

  totalPages = computed(() => {
    const total = this.activeTab() === 'system' ? this.logs().length : this.vveLogs().length;
    return Math.ceil(total / this.pageSize) || 1;
  });

  paginatedLogs = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    const end = start + this.pageSize;
    return this.logs().slice(start, end);
  });

  paginatedVveLogs = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    const end = start + this.pageSize;
    return this.vveLogs().slice(start, end);
  });

  pageInfo = computed(() => {
    const total = this.activeTab() === 'system' ? this.logs().length : this.vveLogs().length;
    const start = total === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1;
    const end = Math.min(this.currentPage() * this.pageSize, total);
    return { start, end, total };
  });

  visiblePages = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: (string | number)[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push('...');
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
        pages.push(i);
      }
      if (current < total - 2) pages.push('...');
      pages.push(total);
    }

    return pages;
  });

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.loadLogs();
  }

  onFilterChange() {
    this.currentPage.set(1);
    this.loadLogs();
  }

  onTabChange(tab: 'system' | 'vve') {
    this.activeTab.set(tab);
    this.currentPage.set(1);
    if (tab === 'vve' && this.vveLogs().length === 0) {
      this.loadVveLogs();
    }
  }

  onPageSizeChange() {
    this.currentPage.set(1);
  }

  loadLogs() {
    this.loading.set(true);
    this.error.set(null);

    const eventType = this.selectedEventType as AuditEventType | undefined;

    this.auditLogsService.getAllLogs(500, eventType || undefined).subscribe({
      next: (response) => {
        this.logs.set(response.data || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load audit logs', err);
        this.error.set('Failed to load audit logs. Please try again.');
        this.loading.set(false);
      }
    });
  }

  loadVveLogs() {
    this.loading.set(true);
    this.error.set(null);

    this.auditLogsService.getVveUpdateLogs(500).subscribe({
      next: (response) => {
        this.vveLogs.set(response.data || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load VVE logs', err);
        this.error.set('Failed to load VVE logs. Please try again.');
        this.loading.set(false);
      }
    });
  }



  // Pagination methods
  prevPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
    }
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
    }
  }

  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }



  translateResult(result: string): string {
    const key = `AUDIT_LOGS.RESULT_${result.toUpperCase()}`;
    const translated = this.t.translate(key);
    return translated === key ? result : translated;
  }

  translateEventType(eventType: string): string {
    const key = `AUDIT_LOGS.EVENT_${eventType.toUpperCase()}`;
    const translated = this.t.translate(key);
    return translated === key ? eventType.replace(/_/g, ' ') : translated;
  }

  getEventTypeClass(eventType: string): Record<string, boolean> {
    const classes: Record<string, boolean> = {};

    switch (eventType) {
      case 'login_success':
        classes['bg-green-100'] = true;
        classes['text-green-800'] = true;
        break;
      case 'login_failure':
      case 'access_denied':
        classes['bg-red-100'] = true;
        classes['text-red-800'] = true;
        break;
      case 'logout':
        classes['bg-gray-100'] = true;
        classes['text-gray-800'] = true;
        break;
      case 'access_attempt':
        classes['bg-blue-100'] = true;
        classes['text-blue-800'] = true;
        break;
      default:
        classes['bg-yellow-100'] = true;
        classes['text-yellow-800'] = true;
    }

    return classes;
  }
}
