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
import { ResourcesService } from '../../../core/services/resources.service';
import { TranslationService } from '../../../core/translation.service';
import { PhysicalResourceDto } from '../../../api/models/physical-resource-dto';

@Component({
	selector: 'app-resources-search',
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
	templateUrl: './resources-search.html',
	styleUrls: ['./resources-search.scss']
})
export class ResourcesSearch {
	private fb = inject(FormBuilder);
	private api = inject(ResourcesService);
	t = inject(TranslationService);

	searchForm = this.fb.group({
		codeFilter: [''],
		descriptionFilter: [''],
		typeFilter: [''],
		statusFilter: ['']
	});

	loading = signal(false);
	results = signal<PhysicalResourceDto[]>([]);
	displayedColumns: string[] = ['code', 'description', 'type', 'status', 'assignedArea'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);

		const params = {
			code: this.searchForm.value.codeFilter || undefined,
			description: this.searchForm.value.descriptionFilter || undefined,
			type: this.searchForm.value.typeFilter || undefined,
			status: this.searchForm.value.statusFilter || undefined
		};

		this.api.searchPhysicalResources(params).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data) => {
				this.results.set(data as PhysicalResourceDto[]);
			},
			error: (err: any) => {
				console.error('Erro ao pesquisar recursos físicos:', err);
			}
		});
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
	}
}



