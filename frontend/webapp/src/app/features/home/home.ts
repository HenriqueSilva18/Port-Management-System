import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrganizationService } from '../../core/organization.service';
import { OrganizationDto } from '../../api/models/organization-dto';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

interface WeatherForecast {
  date: string;
  temperatureC: number;
  temperatureF: number;
  summary: string;
  humidity: number;
  windSpeed: number;
  windDirection: string;
  pressure: number;
  visibility: number;
  uvIndex: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private svc = inject(OrganizationService);
  private http = inject(HttpClient);
  private router = inject(Router);
  t = inject(TRANSLATION_SERVICE_TOKEN); // ✅ injeta o tradutor

  data = signal<OrganizationDto[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  weather = signal<WeatherForecast | null>(null);
  weatherLoading = signal(false);

  ngOnInit(): void {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (d: any) => {
        this.data.set(d ?? []);
        this.loading.set(false);
      },
      error: (e: any) => {
        this.error.set(e?.message ?? this.t.translate('error'));
        this.loading.set(false);
      }
    });
    this.loadWeather();
  }

  loadWeather(): void {
    this.weatherLoading.set(true);
    const url = `${environment.apiBaseUrl}/api/WeatherForecast`;

    this.http.get<WeatherForecast>(url).subscribe({
      next: (data) => {
        this.weather.set(data);
        this.weatherLoading.set(false);
      },
      error: (e) => {
        console.error('Error fetching weather:', e);
        this.weatherLoading.set(false);
      },
    });
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }
}
