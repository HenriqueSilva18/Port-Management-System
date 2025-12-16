import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PrivacyPolicy {
    id: string;
    version: string;
    title: string;
    content: string;
    effectiveDate: string;
    createdAt: string;
    createdBy: string;
    isActive: boolean;
    previousVersionId?: string;
}

export interface CreatePolicyDTO {
    version: string;
    title: string;
    content: string;
    effectiveDate: string;
}

export interface PolicyAcceptanceStatus {
    needsAcceptance: boolean;
    currentPolicy?: PrivacyPolicy;
    hasAccepted: boolean;
}

export interface AcceptanceStats {
    policyVersionId: string;
    acceptanceCount: number;
}

@Injectable({
    providedIn: 'root'
})
export class PrivacyPolicyService {
    private apiUrl = `${environment.oemBackendUrl}/api/privacy-policy`;

    constructor(private http: HttpClient) { }

    // Public endpoints
    getCurrentPolicy(): Observable<PrivacyPolicy> {
        return this.http.get<PrivacyPolicy>(`${this.apiUrl}/current`);
    }

    getPolicyHistory(): Observable<PrivacyPolicy[]> {
        return this.http.get<PrivacyPolicy[]>(`${this.apiUrl}/history`);
    }

    // Authenticated endpoints
    getAcceptanceStatus(): Observable<PolicyAcceptanceStatus> {
        return this.http.get<PolicyAcceptanceStatus>(`${this.apiUrl}/acceptance-status`);
    }

    acceptPolicy(policyVersionId: string): Observable<any> {
        return this.http.post(`${this.apiUrl}/accept`, { policyVersionId });
    }

    // Admin endpoints
    createPolicy(policy: CreatePolicyDTO): Observable<PrivacyPolicy> {
        return this.http.post<PrivacyPolicy>(this.apiUrl, policy);
    }

    getAcceptanceStats(policyVersionId: string): Observable<AcceptanceStats> {
        return this.http.get<AcceptanceStats>(`${this.apiUrl}/${policyVersionId}/stats`);
    }
}
