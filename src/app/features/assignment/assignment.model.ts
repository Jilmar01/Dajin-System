import { AssetResponse } from '../asset/asset.model';
import { UserResponse } from '../user/user.model';
import { AssignmentStatus } from './assignment.status';

export interface AssignmentResponse {
  id: number;
  activo: AssetResponse;
  usuario: UserResponse;
  fechaAsignacion: string;
  fechaDevolucion: string | null;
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
