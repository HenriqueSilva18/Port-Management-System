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
import { VesselTypesService } from '../../../core/services/vessel-types.service';
import { TranslationService } from '../../../core/translation.service';
import { VesselTypeDto } from '../../../api/models/vessel-type-dto';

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
  private api = inject(VesselTypesService);
  t = inject(TranslationService);

  searchForm = this.fb.group({
    nameFilter: [''],
    descriptionFilter: ['']
  });

  loading = signal(false);
  results = signal<VesselTypeDto[]>([]);

  displayedColumns: string[] = ['name', 'description', 'capacity', 'maxBays', 'maxRows', 'maxTier'];

  onSearch(): void {
    if (this.searchForm.invalid) {
      return;
    }

    this.loading.set(true);
    this.results.set([]);

    const params = {
      nameFilter: this.searchForm.value.nameFilter ?? undefined,
      descriptionFilter: this.searchForm.value.descriptionFilter ?? undefined
    };

    this.api.searchVesselTypes(params).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (data) => {
        this.results.set(data as VesselTypeDto[]);
      },
      error: (err: any) => {
        console.error('Erro ao pesquisar vessel types:', err);
        // TODO: Mostrar mensagem de erro ao utilizador
      }
    });
  }

  onClear(): void {
    this.searchForm.reset();
    this.results.set([]);
  }
}
