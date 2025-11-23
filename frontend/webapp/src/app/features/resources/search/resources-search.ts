import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin, map } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ResourcesService } from '../../../core/services/resources.service';
import { QualificationsService } from '../../../core/services/qualifications.service';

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
	private resourceService = inject(ResourcesService);
	private qualificationsService = inject(QualificationsService);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	// Mapeamento para permitir pesquisa em português
	private readonly typeMapping: Record<string, string> = {
		'Grua STS': 'STS_CRANE',
		'Grua RTG': 'RTG_CRANE',
		'Empilhador Reach Stacker': 'REACH_STACKER',
		'Empilhador': 'FORKLIFT',
		'Camião': 'TRUCK',
		'STS Crane': 'STS_CRANE',
		'RTG Crane': 'RTG_CRANE',
		'Reach Stacker': 'REACH_STACKER',
		'Forklift': 'FORKLIFT',
		'Truck': 'TRUCK'
	};

	private readonly statusMapping: Record<string, string> = {
		'Ativo': 'ACTIVE',
		'Inativo': 'INACTIVE',
		'Manutenção': 'MAINTENANCE',
		'Active': 'ACTIVE',
		'Inactive': 'INACTIVE',
		'Maintenance': 'MAINTENANCE'
	};

	searchForm = this.fb.group({
		codeFilter: [''],
		descriptionFilter: [''],
		typeFilter: [''],
		statusFilter: ['']
	});

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	results = signal<any[]>([]);
	displayedColumns: string[] = ['code', 'description', 'type', 'status', 'assignedArea', 'requiredQualifications', 'setupTime', 'operationalWindows'];

	getRequiredQualifications(resource: any): string {
		if (!resource.requiredQualifications || resource.requiredQualifications.length === 0) {
			return '-';
		}
		// Format as "Name (x2), Name2 (x1)"
		return resource.requiredQualifications
			.map((req: any) => `${req.qualificationName} (×${req.requiredCount})`)
			.join(', ');
	}

	/**
	 * Transform requiredStaff map {code: count} into requiredQualifications array
	 */
	private transformRequiredStaff(resource: any, qualificationsMap: Map<string, any>): any {
		const requiredQualifications: any[] = [];

		if (resource.requiredStaff && typeof resource.requiredStaff === 'object') {
			Object.entries(resource.requiredStaff).forEach(([code, count]) => {
				const qualification = qualificationsMap.get(code);
				requiredQualifications.push({
					qualificationCode: code,
					qualificationName: qualification?.name || code,
					requiredCount: count
				});
			});
		}

		return {
			...resource,
			requiredQualifications
		};
	}

	getSetupTime(resource: any): string {
		return resource.setupTimeFormatted || '-';
	}

	getOperationalWindows(resource: any): string {
		if (!resource.operationalWindows || resource.operationalWindows.length === 0) {
			return '-';
		}

		return resource.operationalWindows
			.map((window: any) => `${this.t.translate(window.day)} ${window.startTime}-${window.endTime}`)
			.join('; ');
	}

	getTranslatedType(type: string): string {
		return this.t.translate(type) || type;
	}

	getTranslatedStatus(status: string): string {
		return this.t.translate(status) || status;
	}

	/**
	 * Converte valores traduzidos de volta para os valores da API
	 */
	private normalizeSearchValue(value: string | undefined, mapping: Record<string, string>): string | undefined {
		if (!value) return undefined;

		const trimmedValue = value.trim();
		// Se o valor já está no formato da API (maiúsculas com underscore), retorna direto
		if (trimmedValue === trimmedValue.toUpperCase() && trimmedValue.includes('_')) {
			return trimmedValue;
		}

		// Procura no mapeamento (case-insensitive)
		const mappedValue = Object.entries(mapping).find(
			([key]) => key.toLowerCase() === trimmedValue.toLowerCase()
		)?.[1];

		return mappedValue || trimmedValue;
	}

	onSearch(): void {
		this.loading.set(true);
		this.results.set([]);
		this.errorMessage.set(null);

		// Normaliza os valores de pesquisa para permitir busca em português
		const params = {
			code: this.searchForm.value.codeFilter || undefined,
			description: this.searchForm.value.descriptionFilter || undefined,
			type: this.normalizeSearchValue(this.searchForm.value.typeFilter || undefined, this.typeMapping),
			status: this.normalizeSearchValue(this.searchForm.value.statusFilter || undefined, this.statusMapping)
		};

		// Fetch resources and qualifications in parallel
		forkJoin({
			resources: this.resourceService.searchPhysicalResources(params),
			qualifications: this.qualificationsService.getQualifications()
		}).pipe(
			map(({ resources, qualifications }) => {
				// Create a map for quick qualification lookups
				const qualificationsMap = new Map<string, any>();
				qualifications.forEach((qual: any) => {
					qualificationsMap.set(qual.code, qual);
				});

				// Transform each resource to include requiredQualifications
				return resources.map((resource: any) =>
					this.transformRequiredStaff(resource, qualificationsMap)
				);
			}),
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (data: any) => {
				this.results.set(data);
				if (!data || data.length === 0) {
					this.errorMessage.set(this.t.translate('no_results_found'));
				}
			},
			error: (err: any) => {
				console.error('Error searching physical resources:', err);

				// Tratamento de erros mais amigável
				let processedMessage = this.t.translate('error_searching');

				if (err.status === 0) {
					// Erro de conexão
					processedMessage = this.t.translate('connection_error');
				} else if (err.status === 404) {
					// Não encontrado
					processedMessage = this.t.translate('no_results_found');
				} else if (err.status === 400) {
					// Bad request - tentar extrair mensagem do backend
					if (err.error?.Errors && Array.isArray(err.error.Errors) && err.error.Errors.length > 0) {
						processedMessage = err.error.Errors[0];
					} else if (err.error?.Message) {
						processedMessage = err.error.Message;
					} else {
						processedMessage = this.t.translate('invalid_search_parameters');
					}
				} else if (err.status === 500) {
					// Erro do servidor
					processedMessage = this.t.translate('server_error');
				} else if (err.error?.Errors && Array.isArray(err.error.Errors) && err.error.Errors.length > 0) {
					processedMessage = err.error.Errors[0];
				} else if (err.error?.Message) {
					processedMessage = err.error.Message;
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



