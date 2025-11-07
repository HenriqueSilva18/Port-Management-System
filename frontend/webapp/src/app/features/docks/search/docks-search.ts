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
import { DocksService } from '../../../core/services/docks.service';
import { VesselTypesService } from '../../../core/services/vessel-types.service';
import { TranslationService } from '../../../core/translation.service';
import { DockDto } from '../../../api/models/dock-dto';
import { VesselTypeDto } from '../../../api/models/vessel-type-dto';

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
  private api = inject(DocksService);
  t = inject(TranslationService);

  private vesselTypesApi = inject(VesselTypesService);

  searchForm = this.fb.group({
    nameFilter: [''],
    locationFilter: [''],
    vesselTypeName: ['']
  });

  loading = signal(false);
  results = signal<DockDto[]>([]);

  vesselTypesList = signal<VesselTypeDto[]>([]);
  loadingVesselTypes = signal(false);

  displayedColumns: string[] = ['id', 'name', 'location', 'length', 'depth', 'maxDraft', 'allowedVesselTypeNames'];

  ngOnInit(): void {
    this.loadingVesselTypes.set(true);
    this.vesselTypesApi.searchVesselTypes({}).pipe(
      finalize(() => this.loadingVesselTypes.set(false))
    ).subscribe({
      next: (data) => {
        this.vesselTypesList.set(data);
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

    const params = {
      nameFilter: this.searchForm.value.nameFilter ?? undefined,
      locationFilter: this.searchForm.value.locationFilter ?? undefined,
      vesselTypeName: this.searchForm.value.vesselTypeName ?? undefined
    };

    this.api.searchDocks(params).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (data: DockDto[]) => {
        this.results.set(data);
      },
      error: (err: any) => {
        console.error('Error searching docks:', err);
        // TODO: Show error message to user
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
  }
}
