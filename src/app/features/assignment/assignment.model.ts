import { AssetResponse } from '../asset/asset.model';
import { Rol } from '../../models/rol';
import { AssignmentStatus } from './assignment.status';

export interface AssignmentEmployee {
  id: number;
  nombres: string;
  apellidos: string;
  departamento: string;
  departamentoId: number;
}

export interface AssignmentManager {
  id: number;
  rol: Rol;
  username: string;
}

export interface AssignmentResponse {
  id: number;
  activo: AssetResponse;
  empleado: AssignmentEmployee;
  gestor: AssignmentManager;
  fechaAsignacion: string;
  fechaDevolucion: string | null;
  esPrestamo: boolean;
  fechaLimiteDevolucion: string | null;
  estadoAsignacion: AssignmentStatus;
  observaciones: string | null;
  creado: string;
}

export interface AssignmentRequest {
  activoId: number;
  usuarioId: number;
  fechaAsignacion?: string;
  observaciones?: string;
}

export interface ReturnAssignmentRequest {
  fechaDevolucion?: string;
  observaciones?: string;
}
