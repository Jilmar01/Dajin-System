import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ActionResponse } from '../../models/action-response';
import {
  AssignmentRequest,
  AssignmentResponse,
  ReturnAssignmentRequest,
} from './assignment.model';

@Injectable({
  providedIn: 'root',
})
export class AssignmentService {
  private readonly httpClient = inject(HttpClient);
  private readonly routeAssignments = `${environment.apiURL}/asignaciones`;

  getAssignments(): Observable<AssignmentResponse[]> {
    return this.httpClient
      .get<ActionResponse<AssignmentResponse[]>>(this.routeAssignments)
      .pipe(map((res) => res.results));
  }

  getMyAssignments(): Observable<AssignmentResponse[]> {
    return this.httpClient
      .get<ActionResponse<AssignmentResponse[]>>(`${this.routeAssignments}/mis`)
      .pipe(map((res) => res.results));
  }

  getAssignmentsByAsset(assetId: number): Observable<AssignmentResponse[]> {
    return this.httpClient
      .get<ActionResponse<AssignmentResponse[]>>(`${this.routeAssignments}/activo/${assetId}`)
      .pipe(map((res) => res.results));
  }

  getAssignmentsByEmployee(employeeId: number): Observable<AssignmentResponse[]> {
    return this.httpClient
      .get<ActionResponse<AssignmentResponse[]>>(`${this.routeAssignments}/empleado/${employeeId}`)
      .pipe(map((res) => res.results));
  }

  createAssignment(assignment: AssignmentRequest): Observable<AssignmentResponse> {
    return this.httpClient
      .post<ActionResponse<AssignmentResponse>>(this.routeAssignments, assignment)
      .pipe(map((res) => res.results));
  }

  returnAssignment(
    id: number,
    request?: ReturnAssignmentRequest
  ): Observable<AssignmentResponse> {
    return this.httpClient
      .put<ActionResponse<AssignmentResponse>>(
        `${this.routeAssignments}/${id}/devolver`,
        request ?? {}
      )
      .pipe(map((res) => res.results));
  }
}
