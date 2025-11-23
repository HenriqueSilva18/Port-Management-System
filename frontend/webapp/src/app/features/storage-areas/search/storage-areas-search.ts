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
import { StorageAreasService } from '../../../core/services/storage-areas.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

@Component({
	selector: 'app-storage-areas-search',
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
	templateUrl: './storage-areas-search.html',
	styleUrls: ['./storage-areas-search.scss']
})
export class StorageAreasSearch {
	private fb = inject(FormBuilder);
	private api = inject(StorageAreasService);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	searchForm = this.fb.group({
		nameFilter: [''],
		locationFilter: ['']
	});

	loading = signal(false);
	results = signal<any[]>([]);
	displayedColumns: string[] = ['id', 'name', 'location', 'type', 'maximumCapacityTEUs', 'currentOccupancyTEUs'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);

		this.api.getAllStorageAreas().pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data) => {
				let filtered = data as any[];
				const nameFilter = this.searchForm.value.nameFilter?.toLowerCase().trim();
				const locationFilter = this.searchForm.value.locationFilter?.toLowerCase().trim();

				if (nameFilter) {
					filtered = filtered.filter(sa => sa.name?.toLowerCase().includes(nameFilter));
				}
				if (locationFilter) {
					filtered = filtered.filter(sa => sa.location?.toLowerCase().includes(locationFilter));
				}

				this.results.set(filtered);
			},
			error: (err: any) => {
				console.error('Erro ao pesquisar áreas de armazenamento:', err);
			}
		});
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
	}
}



