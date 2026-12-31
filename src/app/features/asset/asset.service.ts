import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { AssetDepreciation, AssetDepreciationRow, AssetFilters, AssetRequest, AssetResponse } from './asset.model';
import { ActionResponse } from '../../models/action-response';
import { environment } from '../../../environments/environment';
import { AssetStatus } from './asset.status';

@Service()
export class AssetService {
    private readonly httpClient = inject(HttpClient);

    private readonly routeAssets = `${environment.apiURL}/activos`;

    getAssets(): Observable<AssetResponse[]> {
        return this.httpClient
            .get<ActionResponse<AssetResponse[]>>(this.routeAssets)
            .pipe(map(res => res.results));
    }

    getAssetById(id: number): Observable<AssetResponse> {
        return this.httpClient
            .get<ActionResponse<AssetResponse>>(`${this.routeAssets}/${id}`)
            .pipe(map((res) => res.results));
    }

    getDepreciation(id: number): Observable<AssetDepreciation> {
        return this.httpClient
            .get<ActionResponse<AssetDepreciation>>(`${this.routeAssets}/${id}/depreciacion`)
            .pipe(map((res) => res.results));
    }

    getDepreciations(): Observable<AssetDepreciationRow[]> {
        return this.httpClient
            .get<ActionResponse<AssetDepreciationRow[]>>(`${environment.apiURL}/depreciaciones`)
            .pipe(map((res) => res.results));
    }

    filterAssets(filters: AssetFilters): Observable<AssetResponse[]> {
        let params = new HttpParams();
        if (filters.estado) {
            params = params.set('estado', filters.estado);
        }
        return this.httpClient
            .get<ActionResponse<AssetResponse[]>>(this.routeAssets, { params })
            .pipe(map(res => res.results));
    }

    addAsset(asset: AssetRequest): Observable<AssetResponse> {
        return this.httpClient
            .post<ActionResponse<AssetResponse>>(this.routeAssets, asset)
            .pipe(map(res => res.results));
    }

    updateAsset(id: number, asset: AssetRequest): Observable<AssetResponse> {
        return this.httpClient
            .put<ActionResponse<AssetResponse>>(`${this.routeAssets}/${id}`, asset)
            .pipe(map(res => res.results));
    }

    updateStatusAssets(id: number, status: AssetStatus): Observable<AssetResponse> {
        return this.httpClient
            .put<ActionResponse<AssetResponse>>(`${this.routeAssets}/${id}/estado`, { estado: status })
            .pipe(map(res => res.results));
    }
    
    deleteAsset(id: number): Observable<void> {
        return this.httpClient.delete<void>(`${this.routeAssets}/${id}`);
    }

}
