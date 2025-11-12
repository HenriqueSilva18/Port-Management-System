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
import { StaffService } from '../../../core/services/staff.service';
import { TranslationService } from '../../../core/translation.service';
import { StaffMemberDto } from '../../../api/models/staff-member-dto';

@Component({
	selector: 'app-staff-search',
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
	templateUrl: './staff-search.html',
	styleUrls: ['./staff-search.scss']
})
export class StaffSearch {
	private fb = inject(FormBuilder);
	private api = inject(StaffService);
	t = inject(TranslationService);

	searchForm = this.fb.group({
		numberFilter: [''],
		nameFilter: [''],
		statusFilter: ['']
	});

	loading = signal(false);
	results = signal<StaffMemberDto[]>([]);
	displayedColumns: string[] = ['mecanographicNumber', 'name', 'email', 'phone', 'currentStatus'];

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);

		const params = {
			number: this.searchForm.value.numberFilter || undefined,
			name: this.searchForm.value.nameFilter || undefined,
			status: this.searchForm.value.statusFilter || undefined
		};

		this.api.getStaffMembers(params).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data) => {
				this.results.set(data as StaffMemberDto[]);
			},
			error: (err: any) => {
				console.error('Erro ao pesquisar membros do staff:', err);
			}
		});
	}

	onClear(): void {
		this.searchForm.reset();
		this.results.set([]);
	}
}



