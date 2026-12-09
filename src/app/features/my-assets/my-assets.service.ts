import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActionResponse,
  MantenimientoRequest,
  MantenimientoResponse,
  MiAsignacionResponse,
} from './my-assets.model';

@Injectable({ providedIn: 'root' })
export class MyAssetsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiURL;

  getMisAsignaciones(): Observable<MiAsignacionResponse[]> {
    return this.http
      .get<ActionResponse<MiAsignacionResponse[]>>(`${this.apiUrl}/asignaciones/mis`)
      .pipe(map((res) => res.results ?? []));
  }

  getMisReportes(): Observable<MantenimientoResponse[]> {
    return this.http
      .get<ActionResponse<MantenimientoResponse[]>>(`${this.apiUrl}/mantenimientos`)
      .pipe(map((res) => res.results ?? []));
  }

  reportarMantenimiento(
    payload: MantenimientoRequest,
  ): Observable<ActionResponse<MantenimientoResponse>> {
    return this.http.post<ActionResponse<MantenimientoResponse>>(
      `${this.apiUrl}/mantenimientos`,
      payload,
    );
  }
}
