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

export interface DepreciationPeriod {
    anio: number;
    fechaCorte: string;
    depreciacionAnual: number;
    depreciacionAcumulada: number;
    valorEnLibros: number;
    porcentajeRestante: number;
}

export interface AssetDepreciation {
    activoId: number;
    fechaAdquisicion: string;
    fechaCalculo: string;
    finVidaUtil: string;
    costoAdquisicion: number;
    tasaAnual: number;
    vidaUtilAnios: number;
    depreciacionAcumulada: number;
    valorActual: number;
    totalmenteDepreciado: boolean;
    periodos: DepreciationPeriod[];
}

/** Fila de la lista de depreciación. */
export interface AssetDepreciationRow {
    activoId: number;
    codigoInventario: string;
    nombre: string;
    categoria: string;
    estado: AssetStatus;
    fechaAdquisicion: string;
    finVidaUtil: string;
    costoAdquisicion: number;
    tasaAnual: number;
    vidaUtilAnios: number;
    depreciacionAcumulada: number;
    valorActual: number;
}

export interface AssetFilters {
    estado?: AssetStatus;
}
