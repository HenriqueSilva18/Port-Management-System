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
import { QualificationsService } from '../../../core/services/qualifications.service';
import { TranslationService } from '../../../core/translation.service';
import { QualificationDto } from '../../../api/models/qualification-dto';

@Component({
	selector: 'app-qualifications-search',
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
	templateUrl: './qualifications-search.html',
	styleUrls: ['./qualifications-search.scss']
})
export class QualificationsSearch {
	private fb = inject(FormBuilder);
	private api = inject(QualificationsService);
	t = inject(TranslationService);

	searchForm = this.fb.group({
		codeFilter: [''],
		nameFilter: ['']
	});

	loading = signal(false);
	results = signal<QualificationDto[]>([]);
	displayedColumns: string[] = ['code', 'name'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);

		const params = {
			code: this.searchForm.value.codeFilter || undefined,
			name: this.searchForm.value.nameFilter || undefined
		};

		this.api.getQualifications(params).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data) => {
				this.results.set(data as QualificationDto[]);
			},
			error: (err: any) => {
				console.error('Erro ao pesquisar qualificações:', err);
			}
		});
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
	}
}


