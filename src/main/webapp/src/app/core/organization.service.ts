import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { OrganizationDto } from "../api/models/organization-dto";

@Injectable({ providedIn: "root" })
export class OrganizationService {
  private http = inject(HttpClient);
  private readonly base = "/api/Organization"; // ajusta se o endpoint for diferente no teu Swagger

  getAll$(): Observable<OrganizationDto[]> {
    return this.http.get<OrganizationDto[]>(this.base);
  }
}
