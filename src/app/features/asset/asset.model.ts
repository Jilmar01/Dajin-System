import { AssetStatus } from "./asset.status";
import { CategoryResponse } from "../category/category.model";

export interface AssetResponse {
    id: number;
    codigoInventario: string;
    nombre: string;
    marca: string;
    modelo: string;
    numeroSerie: string;
    costoAdquisicion: number;
    moneda: string;
    estado: AssetStatus;
    fechaAdquisicion: string;
    finGarantia: string;
    categoria: CategoryResponse;
    creado: string;
}

export interface AssetRequest {
    codigoInventario: string;
    nombre: string;
    marca: string;
    modelo: string;
    numeroSerie: string;
    costoAdquisicion: number;
    moneda: string;
    fechaAdquisicion: string;
    finGarantia: string;
    categoriaId: number;
}

export interface AssetFilters {
    estado?: AssetStatus;
}
