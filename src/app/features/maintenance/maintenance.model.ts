export interface ActionResponse<T> {
  success: boolean;
  message: string;
  results: T;
}

export type TipoMantenimiento = 'FALLA_REPORTADA' | 'PREVENTIVO' | 'CORRECTIVO';
export type EstadoMantenimiento = 'ABIERTO' | 'EN_PROCESO' | 'RESUELTO';

export interface MantenimientoAdminResponse {
  id: number;
  activo: {
    id: number;
    codigoInventario: string;
    nombre: string;
  };
  empleado?: {
    id: number;
    nombreCompleto?: string;
    nombres?: string;
    apellidos?: string;
    codigoEmpleado?: string;
  };
  tipo: TipoMantenimiento;
  descripcion: string;
  estado: EstadoMantenimiento;
  fechaReporte: string;
  fechaResolucion?: string | null;
}

export interface MantenimientoEstadoRequest {
  estado: EstadoMantenimiento;
}

export interface MantenimientoRequest {
  activoId: number;
  tipo: TipoMantenimiento;
  descripcion: string;
}
