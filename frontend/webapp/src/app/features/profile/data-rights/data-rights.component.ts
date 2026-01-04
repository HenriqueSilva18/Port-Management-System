import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { provideIcons } from '@ng-icons/core';
import { lucideDownload, lucideSend, lucideHistory, lucideAlertCircle } from '@ng-icons/lucide';
import { NgIconComponent } from '@ng-icons/core';

@Component({
    selector: 'app-data-rights',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        NgIconComponent
    ],
    providers: [
        provideIcons({ lucideDownload, lucideSend, lucideHistory, lucideAlertCircle })
    ],
    templateUrl: './data-rights.component.html'
})
export class DataRightsComponent implements OnInit {
    private http = inject(HttpClient);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    loading = false;
    requestType = 'RECTIFICATION';
    requestData = '';
    requests: any[] = [];
    message: { type: 'success' | 'error', text: string } | null = null;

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
                this.showMessage('success', this.t.translate('DATA_RIGHTS.SUCCESS_EXPORT'));
            },
            error: (err) => {
                console.error(err);
                this.loading = false;
                this.showMessage('error', this.t.translate('DATA_RIGHTS.ERROR_EXPORT'));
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
                this.showMessage('success', this.t.translate('DATA_RIGHTS.SUCCESS_REQUEST'));
                this.fetchRequests();
            },
            error: (err) => {
                this.loading = false;
                this.showMessage('error', this.t.translate('DATA_RIGHTS.ERROR_REQUEST'));
            }
        });
    }

    showMessage(type: 'success' | 'error', text: string) {
        this.message = { type, text };
        setTimeout(() => this.message = null, 5000);
    }
}
