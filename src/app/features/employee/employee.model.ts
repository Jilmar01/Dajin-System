import { DepartmentResponse } from '../department/department.model';

export interface EmployeeDirectoryEntry {
  id: number;
  nombres: string;
  apellidos: string;
  departamento: string;
  departamentoId: number;
}

export interface EmployeeResponse {
  id: number;
  cedula: string;
  nombres: string;
  apellidos: string;
  cargo: string;
  activo: boolean;
  departamento: DepartmentResponse;
}

export interface EmployeeRequest {
  cedula: string;
  nombres: string;
  apellidos: string;
  cargo: string;
  departamentoId: number;
  activo?: boolean;
}

