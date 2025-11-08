import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { ApiService } from '../../../core/api.service';
import { TranslationService } from '../../../core/translation.service';

@Component({
	selector: 'app-notifications-search',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		RouterLink,
		MatCardModule,
		MatFormFieldModule,
		MatInputModule,
		MatButtonModule,
		MatIconModule,
		MatTableModule,
		MatProgressSpinnerModule,
		MatDatepickerModule,
		MatNativeDateModule
	],
	templateUrl: './notifications-search.html',
	styleUrls: ['./notifications-search.scss']
})
export class NotificationsSearch {
	private fb = inject(FormBuilder);
	private api = inject(ApiService);
	t = inject(TranslationService);

	searchForm = this.fb.group({
		representativeIdFilter: [''],
		organizationIdFilter: [''],
		vesselIMOFilter: [''],
		statusFilter: [''],
		startDateFilter: [null as Date | null],
		endDateFilter: [null as Date | null]
	});

	loading = signal(false);
	results = signal<any[]>([]);
	displayedColumns: string[] = ['id', 'vesselIMO', 'expectedArrival', 'expectedDeparture', 'status', 'assignedDock'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);

		const params: any = {};
		if (this.searchForm.value.representativeIdFilter) params.representativeId = this.searchForm.value.representativeIdFilter;
		if (this.searchForm.value.organizationIdFilter) params.organizationId = this.searchForm.value.organizationIdFilter;
		if (this.searchForm.value.vesselIMOFilter) params.vesselIMO = this.searchForm.value.vesselIMOFilter;
		if (this.searchForm.value.statusFilter) params.status = this.searchForm.value.statusFilter;
		if (this.searchForm.value.startDateFilter) params.startDate = this.searchForm.value.startDateFilter!.toISOString();
		if (this.searchForm.value.endDateFilter) params.endDate = this.searchForm.value.endDateFilter!.toISOString();

		this.api.searchNotifications(params).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data) => {
				this.results.set(data as any[]);
			},
			error: (err: any) => {
				console.error('Erro ao pesquisar notificações:', err);
			}
		});
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
	}
}



