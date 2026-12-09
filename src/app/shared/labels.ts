import { Rol } from '../models/rol';

/** Etiquetas en español reutilizadas en toda la aplicación. */
export function roleLabel(role: Rol | string | null | undefined): string {
  switch (role) {
    case Rol.ADMIN: return 'Administrador';
    case Rol.GESTOR: return 'Gestor';
    case Rol.EMPLEADO: return 'Empleado';
    default: return 'Usuario';
  }
}

export function maintenanceTypeLabel(type: string | null | undefined): string {
  switch (type) {
    case 'FALLA_REPORTADA': return 'Daño / Falla';
    case 'PREVENTIVO': return 'Preventivo';
    case 'CORRECTIVO': return 'Correctivo';
    default: return type ?? '—';
  }
}

export function maintenanceStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'ABIERTO': return 'Abierto';
    case 'EN_PROCESO': return 'En proceso';
    case 'RESUELTO': return 'Resuelto';
    default: return status ?? '—';
  }
}

export function assetStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'DISPONIBLE': return 'Disponible';
    case 'ASIGNADO': return 'Asignado';
    case 'EN_MANTENIMIENTO': return 'En mantenimiento';
    case 'DE_BAJA': return 'De baja';
    default: return status ?? '—';
  }
}

export function assignmentStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'ACTIVA': return 'Asignado';
    case 'DEVUELTO': return 'Devuelto';
    default: return status ?? '—';
  }
}
