import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ActionResponse } from '../../models/action-response';
import { EmployeeDirectoryEntry, EmployeeRequest, EmployeeResponse } from './employee.model';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly httpClient = inject(HttpClient);
  private readonly routeEmployees = `${environment.apiURL}/empleados`;

  /** Por defecto solo trae empleados activos. */
  getEmployees(includeInactive = false): Observable<EmployeeResponse[]> {
    return this.httpClient
      .get<ActionResponse<EmployeeResponse[]>>(this.routeEmployees, { params: { incluirInactivos: includeInactive } })
      .pipe(map((response) => response.results));
  }

  getEmployeeById(id: number): Observable<EmployeeResponse> {
    return this.httpClient
      .get<ActionResponse<EmployeeResponse>>(`${this.routeEmployees}/${id}`)
      .pipe(map((response) => response.results));
  }

  getEmployeeDirectory(): Observable<EmployeeDirectoryEntry[]> {
    return this.httpClient
      .get<ActionResponse<EmployeeDirectoryEntry[]>>(`${this.routeEmployees}/directorio`)
      .pipe(map((response) => response.results));
  }

  addEmployee(employee: EmployeeRequest): Observable<EmployeeResponse> {
    return this.httpClient
      .post<ActionResponse<EmployeeResponse>>(this.routeEmployees, employee)
      .pipe(map((response) => response.results));
  }

  updateEmployee(id: number, employee: EmployeeRequest): Observable<EmployeeResponse> {
    return this.httpClient
      .put<ActionResponse<EmployeeResponse>>(`${this.routeEmployees}/${id}`, employee)
      .pipe(map((response) => response.results));
  }

  deleteEmployee(id: number): Observable<void> {
    return this.httpClient.delete<void>(`${this.routeEmployees}/${id}`);
  }
}
