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
import { VesselsService } from '../../../core/services/vessels.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { VesselRecordDto } from '../../../api/models/vessel-record-dto';

@Component({
	selector: 'app-vessels-search',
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
	templateUrl: './vessels-search.html',
	styleUrls: ['./vessels-search.scss']
})
export class VesselsSearch {
	private fb = inject(FormBuilder);
	private api = inject(VesselsService);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	searchForm = this.fb.group({
		imoFilter: [''],
		nameFilter: [''],
		operatorFilter: ['']
	});

	loading = signal(false);
	results = signal<VesselRecordDto[]>([]);
	displayedColumns: string[] = ['imo', 'name', 'owner', 'vesselTypeName'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);

		const imo = this.searchForm.value.imoFilter?.trim();
		const name = this.searchForm.value.nameFilter?.trim();
		const operator = this.searchForm.value.operatorFilter?.trim();

		let searchObservable;
		if (imo) {
			searchObservable = this.api.searchVesselRecordsByImo(imo);
		} else if (name) {
			searchObservable = this.api.searchVesselRecordsByName(name);
		} else if (operator) {
			searchObservable = this.api.searchVesselRecordsByOperator(operator);
		} else {
			searchObservable = this.api.getVesselRecords();
		}

		searchObservable.pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data: any[]) => {
				this.results.set(data as VesselRecordDto[]);
			},
			error: (err: any) => {
				console.error('Erro ao pesquisar navios:', err);
			}
		});
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
	}
}



