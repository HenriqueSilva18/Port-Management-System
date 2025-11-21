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
import { OrganizationsService } from '../../../core/services/organizations.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { OrganizationDto } from '../../../api/models/organization-dto';

@Component({
	selector: 'app-organizations-search',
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
	templateUrl: './organizations-search.html',
	styleUrls: ['./organizations-search.scss']
})
export class OrganizationsSearch {
	private fb = inject(FormBuilder);
	private api = inject(OrganizationsService);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	searchForm = this.fb.group({
		legalNameFilter: [''],
		taxNumberFilter: ['']
	});

	loading = signal(false);
	results = signal<OrganizationDto[]>([]);

	displayedColumns: string[] = ['id', 'legalName', 'alternativeName', 'taxNumber', 'city', 'country', 'representatives'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);

		this.api.getAllOrganizations().pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data: OrganizationDto[]) => {
				let filtered = data;

				// Client-side filtering
				const legalNameFilter = this.searchForm.value.legalNameFilter?.toLowerCase().trim();
				const taxNumberFilter = this.searchForm.value.taxNumberFilter?.toLowerCase().trim();

				if (legalNameFilter) {
					filtered = filtered.filter(org =>
						org.legalName?.toLowerCase().includes(legalNameFilter) ||
						org.alternativeName?.toLowerCase().includes(legalNameFilter)
					);
				}

				if (taxNumberFilter) {
					filtered = filtered.filter(org =>
						org.taxNumber?.toLowerCase().includes(taxNumberFilter)
					);
				}

				this.results.set(filtered);
			},
			error: (err: any) => {
				console.error('Erro ao pesquisar organizações:', err);
			}
		});
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
	}
}


