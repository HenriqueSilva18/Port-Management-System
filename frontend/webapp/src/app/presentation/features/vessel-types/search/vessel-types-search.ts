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
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

// Domain Errors
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

@Component({
  selector: 'app-vessel-types-search',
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
  templateUrl: './vessel-types-search.html',
  styleUrls: ['./vessel-types-search.scss']
})
export class VesselTypesSearch {
  private fb = inject(FormBuilder);
  private listVesselTypesUseCase = inject(ListVesselTypesUseCase);
  t = inject(TRANSLATION_SERVICE_TOKEN);

  searchForm = this.fb.group({
    nameFilter: [''],
    descriptionFilter: ['']
  });

  loading = signal(false);
  results = signal<VesselType[]>([]);
  errorMessage = signal<string | null>(null);

  displayedColumns: string[] = ['name', 'description', 'capacity', 'maxBays', 'maxRows', 'maxTier'];

  onSearch(): void {
    if (this.searchForm.invalid) {
      return;
    }

    this.loading.set(true);
    this.results.set([]);
    this.errorMessage.set(null);

    const filters = {
      nameFilter: this.searchForm.value.nameFilter ?? undefined,
      descriptionFilter: this.searchForm.value.descriptionFilter ?? undefined
    };

    this.listVesselTypesUseCase.execute(filters).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (vesselTypes) => {
        this.results.set(vesselTypes);
      },
      error: (err: any) => {
        this.errorMessage.set(this.getErrorMessage(err));
        this.results.set([]);
      }
    });
  }

  onClear(): void {
    this.searchForm.reset();
    this.results.set([]);
    this.errorMessage.set(null);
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
    return this.t.translate('vessel_type_search_error');
  }
}
