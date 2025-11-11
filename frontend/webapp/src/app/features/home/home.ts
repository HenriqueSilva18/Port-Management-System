import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslationService } from '../../core/translation.service';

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
  private http = inject(HttpClient);
  private router = inject(Router);
  t = inject(TranslationService);

  weather = signal<WeatherForecast | null>(null);
  weatherLoading = signal(false);

  ngOnInit(): void {
    this.loadWeather();
  }

  loadWeather(): void {
    this.weatherLoading.set(true);
    this.http.get<WeatherForecast>('/api/WeatherForecast').subscribe({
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
