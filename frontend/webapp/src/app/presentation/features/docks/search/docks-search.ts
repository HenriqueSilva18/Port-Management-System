import { Component, inject, signal, OnInit } from '@angular/core';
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
import { MatSelectModule } from '@angular/material/select';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { ListDocksUseCase } from '@app/application/use-cases/dock/list-docks.use-case';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';

// Domain Errors
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

@Component({
  selector: 'app-docks-search',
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
    MatSelectModule
  ],
  templateUrl: './docks-search.html',
  styleUrls: ['./docks-search.scss']
})
export class DocksSearch implements OnInit {
  private fb = inject(FormBuilder);
  private listDocksUseCase = inject(ListDocksUseCase);
  private listVesselTypesUseCase = inject(ListVesselTypesUseCase);
  t = inject(TRANSLATION_SERVICE_TOKEN);

  searchForm = this.fb.group({
    nameFilter: [''],
    locationFilter: [''],
    vesselTypeName: ['']
  });

  loading = signal(false);
  results = signal<Dock[]>([]);
  errorMessage = signal<string | null>(null);

  vesselTypesList = signal<VesselType[]>([]);
  loadingVesselTypes = signal(false);

  displayedColumns: string[] = ['id', 'name', 'location', 'length', 'depth', 'maxDraft', 'allowedVesselTypeNames'];

  ngOnInit(): void {
    this.loadingVesselTypes.set(true);
    this.listVesselTypesUseCase.execute().pipe(
      finalize(() => this.loadingVesselTypes.set(false))
    ).subscribe({
      next: (vesselTypes) => {
        this.vesselTypesList.set(vesselTypes);
      },
      error: (err) => {
        console.error('Erro a carregar tipos de navio:', err);
      }
    });
  }

  onSearch(): void {
    if (this.searchForm.invalid) {
      return;
    }

    this.loading.set(true);
    this.results.set([]);

    const nameFilter = this.searchForm.value.nameFilter?.toLowerCase() ?? '';
    const locationFilter = this.searchForm.value.locationFilter?.toLowerCase() ?? '';
    const vesselTypeName = this.searchForm.value.vesselTypeName ?? '';

    this.listDocksUseCase.execute().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (docks: Dock[]) => {
        // Apply client-side filtering
        let filteredDocks = docks;

        if (nameFilter) {
          filteredDocks = filteredDocks.filter(dock => 
            dock.name.toLowerCase().includes(nameFilter)
          );
        }

        if (locationFilter) {
          filteredDocks = filteredDocks.filter(dock => 
            dock.location.toLowerCase().includes(locationFilter)
          );
        }

        if (vesselTypeName) {
          filteredDocks = filteredDocks.filter(dock => 
            dock.allowedVesselTypes.some(vt => vt.name === vesselTypeName)
          );
        }

        this.results.set(filteredDocks);
      },
      error: (err: any) => {
        this.errorMessage.set(this.getErrorMessage(err));
        this.results.set([]);
      }
    });
  }

  onClear(): void {
    this.searchForm.reset({
      nameFilter: '',
      locationFilter: '',
      vesselTypeName: ''
    });
    this.results.set([]);
    this.errorMessage.set(null);
  }

  getVesselTypeNames(vesselTypes: VesselType[]): string {
    return vesselTypes.map(vt => vt.name).join(', ');
  }

  private getErrorMessage(err: any): string {
    // Handle domain errors with user-friendly messages
    if (err instanceof ValidationError) {
      return `${this.t.translate('validation_error')}: ${err.message}`;
    }
    if (err instanceof NotFoundError) {
      return `${this.t.translate('not_found_error')}: ${err.message}`;
    }
    if (err instanceof BusinessRuleViolationError) {
      return `${this.t.translate('business_rule_error')}: ${err.message}`;
    }
    if (err instanceof DomainError) {
      return err.message;
    }
    
    // Fallback for non-domain errors
    if (err.message) {
      return err.message;
    }
    return this.t.translate('dock_search_error');
  }
}
