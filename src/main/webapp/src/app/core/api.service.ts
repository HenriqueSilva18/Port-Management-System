import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";

export type OrganizationDTO = { id: string; legalName: string; taxNumber: string; };

@Injectable({ providedIn: "root" })
export class ApiService {
  private http = inject(HttpClient);

  getOrganizations(): Observable<OrganizationDTO[]> {
    return this.http.get<OrganizationDTO[]>("/api/Organization"); // muda o endpoint se precisares
  }
}
