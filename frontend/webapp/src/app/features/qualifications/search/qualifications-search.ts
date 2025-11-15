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
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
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
	t = inject(TRANSLATION_SERVICE_TOKEN);

	searchForm = this.fb.group({
		codeFilter: [''],
		nameFilter: ['']
	});

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	results = signal<QualificationDto[]>([]);
	displayedColumns: string[] = ['code', 'name'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);
		this.errorMessage.set(null);

		const params = {
			code: this.searchForm.value.codeFilter || undefined,
			name: this.searchForm.value.nameFilter || undefined
		};

		this.api.getQualifications(params).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data) => {
				this.results.set(data as QualificationDto[]);
				if (!data || (Array.isArray(data) && data.length === 0)) {
					this.errorMessage.set(this.t.translate('no_results_found'));
				}
			},
			error: (err: any) => {
				console.error('Erro ao pesquisar qualificações:', err);
				let processedMessage = this.t.translate('error_searching');
				if (err.error?.Errors && Array.isArray(err.error.Errors) && err.error.Errors.length > 0) {
					processedMessage = err.error.Errors[0];
				} else if (err.error?.Message) {
					processedMessage = err.error.Message;
				} else if (err.error && typeof err.error === 'string') {
					processedMessage = err.error;
				} else if (err.message) {
					processedMessage = err.message;
				}
				this.errorMessage.set(processedMessage);
			}
		});
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
		this.errorMessage.set(null);
	}
}


