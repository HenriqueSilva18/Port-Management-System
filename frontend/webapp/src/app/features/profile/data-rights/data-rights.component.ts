import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
    selector: 'app-data-rights',
    standalone: true,
    imports: [
        CommonModule,
        MatButtonModule,
        MatCardModule,
        MatSelectModule,
        MatInputModule,
        MatFormFieldModule,
        MatProgressBarModule,
        MatSnackBarModule,
        FormsModule
    ],
    templateUrl: './data-rights.component.html',
    styleUrls: ['./data-rights.component.scss']
})
export class DataRightsComponent implements OnInit {
    private http = inject(HttpClient);
    private snackBar = inject(MatSnackBar);

    loading = false;
    requestType = 'RECTIFICATION';
    requestData = '';
    requests: any[] = [];

    // Targeted at OEM backend (port 3000) where GDPR implementation resides
    private apiUrl = `${environment.oemBackendUrl}/api/gdpr`;

    constructor() { }

    ngOnInit() {
        this.fetchRequests();
    }

    fetchRequests() {
        this.http.get<any[]>(`${this.apiUrl}/requests`).subscribe({
            next: (res) => {
                this.requests = res;
            },
            error: (err) => console.error('Failed to fetch requests', err)
        });
    }

    downloadData() {
        this.loading = true;
        this.http.get(`${this.apiUrl}/export`, {
            responseType: 'blob',
            observe: 'response'
        }).subscribe({
            next: (response) => {
                const blob = response.body as Blob;
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                // Try to get filename from header or default
                const contentDisposition = response.headers.get('content-disposition');
                let filename = 'personal-data.json';
                if (contentDisposition) {
                    const match = contentDisposition.match(/filename="?([^"]+)"?/);
                    if (match) filename = match[1];
                }

                a.download = filename;
                a.click();
                window.URL.revokeObjectURL(url);
                this.loading = false;
                this.snackBar.open('Data exported successfully', 'Close', { duration: 3000 });
            },
            error: (err) => {
                console.error(err);
                this.loading = false;
                this.snackBar.open('Failed to export data', 'Close', { duration: 3000 });
            }
        });
    }

    submitRequest() {
        if (!this.requestData) return;

        this.loading = true;
        const body = {
            type: this.requestType,
            data: this.requestData
        };

        this.http.post(`${this.apiUrl}/request`, body).subscribe({
            next: (res) => {
                this.loading = false;
                this.requestData = '';
                this.snackBar.open('Request submitted successfully', 'Close', { duration: 3000 });
                this.fetchRequests();
            },
            error: (err) => {
                this.loading = false;
                this.snackBar.open('Failed to submit request', 'Close', { duration: 3000 });
            }
        });
    }
}

