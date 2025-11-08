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
import { ApiService } from '../../../core/api.service';
import { TranslationService } from '../../../core/translation.service';
import { ManifestDto } from '../../../api/models/manifest-dto';

@Component({
	selector: 'app-manifests-search',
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
		MatProgressSpinnerModule
	],
	templateUrl: './manifests-search.html',
	styleUrls: ['./manifests-search.scss']
})
export class ManifestsSearch {
	private fb = inject(FormBuilder);
	private api = inject(ApiService);
	t = inject(TranslationService);

	searchForm = this.fb.group({
		notificationIdFilter: ['']
	});

	loading = signal(false);
	results = signal<ManifestDto[]>([]);
	displayedColumns: string[] = ['id', 'notificationId', 'operationType', 'description', 'entriesCount'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);

		const notificationId = this.searchForm.value.notificationIdFilter?.trim();

		if (notificationId) {
			this.api.getManifestsByNotificationId(notificationId).pipe(
				finalize(() => this.loading.set(false))
			).subscribe({
				next: (data) => {
					this.results.set(data as ManifestDto[]);
				},
				error: (err: any) => {
					console.error('Erro ao pesquisar manifestos:', err);
				}
			});
		} else {
			this.api.getAllManifests().pipe(
				finalize(() => this.loading.set(false))
			).subscribe({
				next: (data) => {
					this.results.set(data as ManifestDto[]);
				},
				error: (err: any) => {
					console.error('Erro ao pesquisar manifestos:', err);
				}
			});
		}
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
	}
}



