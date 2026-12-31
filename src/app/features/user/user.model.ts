import { Rol } from "../../models/rol";

export interface UserResponse {
    id: number,
    username: string,
    email: string,
    rol: Rol,
    activo: boolean,
    empleadoId?: number | null,
    creado?: string
}

export interface UserRequest {
    username: string,
    email: string,
    password?: string,
    rol: Rol,
    empleadoId?: number | null,
    activo?: boolean
}

export interface ProfileUpdateRequest {
    username: string,
    email: string,
    password?: string
}
