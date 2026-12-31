import { AssetResponse } from '../asset/asset.model';
import { Rol } from '../../models/rol';
import { AssignmentStatus } from './assignment.status';
import { EmployeeResponse } from '../employee/employee.model';
import { UserResponse } from '../user/user.model';

export interface AssignmentResponse {
  id: number;
  activo: AssetResponse;
  empleado: EmployeeResponse;
  gestor: UserResponse;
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
  empleadoId: number;
  fechaAsignacion?: string;
  esPrestamo?: boolean;
  fechaLimiteDevolucion?: string;
  observaciones?: string;
}

export interface ReturnAssignmentRequest {
  fechaDevolucion?: string;
  observaciones?: string;
}
