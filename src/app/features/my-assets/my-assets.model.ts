export interface ActionResponse<T> {
  success: boolean;
  message: string;
  results: T;
}

export type TipoMantenimiento = 'FALLA_REPORTADA' | 'PREVENTIVO' | 'CORRECTIVO';
export type EstadoMantenimiento = 'ABIERTO' | 'EN_PROCESO' | 'RESUELTO';

export interface MiAsignacionResponse {
  id: number;
  activoId?: number;
  activo?: {
    id: number;
    codigoInventario: string;
    nombre: string;
    marca?: string;
    modelo?: string;
    numeroSerie?: string;
  };
  activoCodigo?: string;
  codigoInventario?: string;
  activoNombre?: string;
  fechaAsignacion: string;
  fechaDevolucion?: string | null;
  esPrestamo: boolean;
  fechaLimiteDevolucion?: string | null;
  estadoAsignacion?: string;
  estado?: string;
  observaciones?: string;
}
export interface MantenimientoRequest {
  activoId: number;
  tipo: TipoMantenimiento;
  descripcion: string;
}

export interface MantenimientoResponse {
  id: number;
  activo: {
    id: number;
    codigoInventario: string;
    nombre: string;
  };
  tipo: TipoMantenimiento;
  descripcion: string;
  estado: EstadoMantenimiento;
  fechaReporte: string;
  fechaResolucion?: string | null;
}
