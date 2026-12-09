import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActionResponse,
  EstadoMantenimiento,
  MantenimientoAdminResponse,
  MantenimientoEstadoRequest,
  MantenimientoRequest,
} from './maintenance.model';

@Injectable({ providedIn: 'root' })
export class MaintenanceService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiURL}/mantenimientos`;

  listarTodos(): Observable<MantenimientoAdminResponse[]> {
    return this.http
      .get<ActionResponse<MantenimientoAdminResponse[]>>(this.apiUrl)
      .pipe(map((res) => res.results ?? []));
  }

  obtenerPorId(id: number): Observable<MantenimientoAdminResponse> {
    return this.http
      .get<ActionResponse<MantenimientoAdminResponse>>(`${this.apiUrl}/${id}`)
      .pipe(map((res) => res.results));
  }

  actualizarEstado(
    id: number,
    estado: EstadoMantenimiento,
  ): Observable<ActionResponse<MantenimientoAdminResponse>> {
    const payload: MantenimientoEstadoRequest = { estado };
    return this.http.put<ActionResponse<MantenimientoAdminResponse>>(
      `${this.apiUrl}/${id}/estado`,
      payload,
    );
  }

  crear(payload: MantenimientoRequest): Observable<ActionResponse<MantenimientoAdminResponse>> {
    return this.http.post<ActionResponse<MantenimientoAdminResponse>>(this.apiUrl, payload);
  }
}
