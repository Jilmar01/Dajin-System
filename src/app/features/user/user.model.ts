import { Rol } from "../../models/rol";

export interface UserResponse {
    id: number,
    username: string,
    email: string,
    rol: Rol,
    activo: boolean,
    creado?: string
}

export interface UserRequest {
    username: string,
    email: string,
    password?: string,
    rol: Rol
}
