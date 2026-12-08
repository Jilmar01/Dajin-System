import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { map, Observable } from "rxjs";
import { ProfileUpdateRequest, UserRequest, UserResponse } from "./user.model";
import { ActionResponse } from "../../models/action-response";
import { environment } from "../../../environments/environment";

@Injectable({ providedIn: 'root' })
export class UserService {
    private readonly httpCliente = inject(HttpClient);

    getProfile(): Observable<UserResponse> {
        return this.httpCliente
            .get<ActionResponse<UserResponse>>(`${environment.apiURL}/perfil`)
            .pipe(map((res) => res.results));
    }

    updateProfile(profile: ProfileUpdateRequest): Observable<UserResponse> {
        return this.httpCliente
            .put<ActionResponse<UserResponse>>(`${environment.apiURL}/perfil`, profile)
            .pipe(map((res) => res.results));
    }

    getUsers(): Observable<UserResponse[]> {
        return this.httpCliente
            .get<ActionResponse<UserResponse[]>>(`${environment.apiURL}/usuarios`)
            .pipe(map((res) => res.results));
    }

    getUserById(id: number): Observable<UserResponse> {
        return this.httpCliente
            .get<ActionResponse<UserResponse>>(`${environment.apiURL}/usuarios/${id}`)
            .pipe(map((res) => res.results));
    }

    addUser(user: UserRequest): Observable<UserResponse> {
        return this.httpCliente
            .post<ActionResponse<UserResponse>>(`${environment.apiURL}/usuarios`, user)
            .pipe(map((res) => res.results));
    }

    updateUser(id: number, user: UserRequest): Observable<UserResponse> {
        return this.httpCliente
            .put<ActionResponse<UserResponse>>(`${environment.apiURL}/usuarios/${id}`, user)
            .pipe(map((res) => res.results));
    }

    deleteUser(id: number): Observable<void> {
        return this.httpCliente.delete<void>(`${environment.apiURL}/usuarios/${id}`);
    }

}
